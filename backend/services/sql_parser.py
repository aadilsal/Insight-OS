import sqlglot
from typing import List, Dict, Any

def parse_sql_schema(sql_content: str) -> Dict[str, Any]:
    """
    Parses a SQL dump and extracts table names, columns, types, and relationships.
    """
    expressions = sqlglot.parse(sql_content)
    schema = {"tables": [], "relationships": [], "quality_checks": []}
    
    for expression in expressions:
        if expression.key == "create":
            if expression.args.get("kind") == "TABLE":
                table_name = expression.this.this.name if hasattr(expression.this, 'this') else expression.this.name
                columns = []
                constraints = []
                duplicate_columns = []
                column_names_seen = set()
                has_primary_key = False
                
                # Extract columns from the schema definition
                for item in expression.this.expressions:
                    if item.key == "column_def":
                        col_name = item.this.name
                        normalized_col = col_name.lower()
                        if normalized_col in column_names_seen:
                            duplicate_columns.append(col_name)
                        column_names_seen.add(normalized_col)

                        col_type = item.args.get("kind").name if item.args.get("kind") else "UNKNOWN"
                        column_meta = {
                            "name": col_name,
                            "type": col_type
                        }
                        
                        # Check for inline foreign key
                        for constraint in item.args.get("constraints", []):
                            kind = getattr(constraint, "kind", None)
                            kind_key = getattr(kind, "key", "") if kind else ""

                            if kind_key == "primarykey":
                                has_primary_key = True
                                column_meta["primary_key"] = True

                            if kind_key == "references":
                                column_meta["foreign_key"] = True
                                schema["relationships"].append({
                                    "from": f"{table_name}.{col_name}",
                                    "to": f"{constraint.kind.this.name}.{constraint.kind.expressions[0].name if constraint.kind.expressions else 'id'}",
                                    "type": "many-to-one",
                                    "from_table": table_name,
                                    "from_column": col_name,
                                    "to_table": constraint.kind.this.name,
                                    "to_column": constraint.kind.expressions[0].name if constraint.kind.expressions else "id"
                                })
                        
                        columns.append(column_meta)
                    
                    elif item.key == "foreign_key":
                        constraints.append("foreign_key")
                        # Handle table-level foreign key constraints
                        from_cols = [c.name for c in item.args["columns"]]
                        to_table = item.args["reference"].this.name
                        to_cols = [c.name for c in item.args["reference"].expressions]
                        
                        for i in range(len(from_cols)):
                            schema["relationships"].append({
                                "from": f"{table_name}.{from_cols[i]}",
                                "to": f"{to_table}.{to_cols[i] if i < len(to_cols) else 'id'}",
                                "type": "many-to-one",
                                "from_table": table_name,
                                "from_column": from_cols[i],
                                "to_table": to_table,
                                "to_column": to_cols[i] if i < len(to_cols) else "id"
                            })

                    elif item.key == "primary_key":
                        has_primary_key = True
                        constraints.append("primary_key")
                
                schema["tables"].append({
                    "name": table_name,
                    "columns": columns
                })

                if duplicate_columns:
                    schema["quality_checks"].append({
                        "type": "duplicate_columns",
                        "severity": "error",
                        "table": table_name,
                        "details": duplicate_columns,
                        "message": f"Duplicate columns found in {table_name}: {', '.join(duplicate_columns)}"
                    })

                if not has_primary_key:
                    schema["quality_checks"].append({
                        "type": "missing_primary_key",
                        "severity": "warning",
                        "table": table_name,
                        "details": [],
                        "message": f"Table {table_name} has no primary key defined."
                    })

                table_has_fk = any(r.get("from_table") == table_name for r in schema["relationships"])
                if not table_has_fk and len(columns) > 1:
                    schema["quality_checks"].append({
                        "type": "missing_foreign_keys",
                        "severity": "info",
                        "table": table_name,
                        "details": [],
                        "message": f"Table {table_name} has no foreign key relationships."
                    })

    if not schema["tables"]:
        schema["quality_checks"].append({
            "type": "no_tables_detected",
            "severity": "error",
            "table": None,
            "details": [],
            "message": "No CREATE TABLE statements were detected in the uploaded SQL."
        })
    
    return schema
