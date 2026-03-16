from typing import Dict, Any, List

class WarehouseBuilder:
    def __init__(self):
        pass

    async def design_schema(self, business_description: str, data_sources: List[str]) -> Dict[str, Any]:
        """
        Uses LLM (mocked) to design an optimal normalized schema based on business needs.
        """
        # In production, this would call Llama/GPT to design the schema
        
        source_templates = self._build_source_templates(data_sources)

        # Mocked design for demo purposes
        if "ecommerce" in business_description.lower() or "store" in business_description.lower():
            normalized_tables = [
                    {
                        "name": "customers",
                        "columns": [
                            {"name": "id", "type": "INT", "primary_key": True},
                            {"name": "name", "type": "TEXT"},
                            {"name": "email", "type": "TEXT", "unique": True},
                            {"name": "created_at", "type": "TIMESTAMP"}
                        ]
                    },
                    {
                        "name": "products",
                        "columns": [
                            {"name": "id", "type": "INT", "primary_key": True},
                            {"name": "title", "type": "TEXT"},
                            {"name": "price", "type": "DECIMAL(10,2)"},
                            {"name": "stock_quantity", "type": "INT"}
                        ]
                    },
                    {
                        "name": "orders",
                        "columns": [
                            {"name": "id", "type": "INT", "primary_key": True},
                            {"name": "customer_id", "type": "INT", "foreign_key": "customers.id"},
                            {"name": "total_amount", "type": "DECIMAL(10,2)"},
                            {"name": "status", "type": "TEXT"}
                        ]
                    }
                ]

            star_tables = [
                {
                    "name": "dim_customer",
                    "columns": [
                        {"name": "customer_key", "type": "INT", "primary_key": True},
                        {"name": "name", "type": "TEXT"},
                        {"name": "email", "type": "TEXT"},
                        {"name": "country", "type": "TEXT"},
                    ],
                },
                {
                    "name": "dim_product",
                    "columns": [
                        {"name": "product_key", "type": "INT", "primary_key": True},
                        {"name": "title", "type": "TEXT"},
                        {"name": "category", "type": "TEXT"},
                    ],
                },
                {
                    "name": "dim_date",
                    "columns": [
                        {"name": "date_key", "type": "INT", "primary_key": True},
                        {"name": "calendar_date", "type": "DATE"},
                        {"name": "month", "type": "INT"},
                        {"name": "quarter", "type": "INT"},
                        {"name": "year", "type": "INT"},
                    ],
                },
                {
                    "name": "fact_orders",
                    "columns": [
                        {"name": "order_key", "type": "INT", "primary_key": True},
                        {"name": "customer_key", "type": "INT", "foreign_key": "dim_customer.customer_key"},
                        {"name": "product_key", "type": "INT", "foreign_key": "dim_product.product_key"},
                        {"name": "date_key", "type": "INT", "foreign_key": "dim_date.date_key"},
                        {"name": "revenue_amount", "type": "DECIMAL(10,2)"},
                    ],
                },
            ]

            normalized_design = {
                "name": "Ecommerce Warehouse (Normalized)",
                "tables": normalized_tables,
                "relationships": [
                    {"from": "orders.customer_id", "to": "customers.id", "type": "many-to-one"}
                ],
            }
            star_design = {
                "name": "Ecommerce Warehouse (Star Schema)",
                "tables": star_tables,
                "relationships": [
                    {"from": "fact_orders.customer_key", "to": "dim_customer.customer_key", "type": "many-to-one"},
                    {"from": "fact_orders.product_key", "to": "dim_product.product_key", "type": "many-to-one"},
                    {"from": "fact_orders.date_key", "to": "dim_date.date_key", "type": "many-to-one"},
                ],
            }

            return {
                "name": "Ecommerce Warehouse",
                "variant": "normalized",
                "normalized": normalized_design,
                "star": star_design,
                "ddl": {
                    "normalized": self._to_sql_ddl(normalized_design),
                    "star": self._to_sql_ddl(star_design),
                },
                "source_templates": source_templates,
            }
        
        generic_design = {
            "name": "Generic Business Warehouse (Normalized)",
            "tables": [
                {
                    "name": "entities",
                    "columns": [
                        {"name": "id", "type": "INT", "primary_key": True},
                        {"name": "name", "type": "TEXT"},
                        {"name": "type", "type": "TEXT"}
                    ]
                }
            ],
            "relationships": []
        }

        return {
            "name": "Generic Business Warehouse",
            "variant": "normalized",
            "normalized": generic_design,
            "star": generic_design,
            "ddl": {
                "normalized": self._to_sql_ddl(generic_design),
                "star": self._to_sql_ddl(generic_design),
            },
            "source_templates": source_templates,
        }

    def _to_sql_ddl(self, design: Dict[str, Any]) -> str:
        statements = []
        for table in design.get("tables", []):
            cols = []
            for col in table.get("columns", []):
                col_def = f"{col['name']} {col.get('type', 'TEXT')}"
                if col.get("primary_key"):
                    col_def += " PRIMARY KEY"
                cols.append(col_def)
            statements.append(f"CREATE TABLE {table['name']} (\n  " + ",\n  ".join(cols) + "\n);")
        return "\n\n".join(statements)

    def _build_source_templates(self, data_sources: List[str]) -> Dict[str, Any]:
        templates = {
            "shopify": {
                "tables": ["orders", "customers", "products", "refunds"],
                "join_keys": ["order_id", "customer_id", "product_id"],
            },
            "stripe": {
                "tables": ["charges", "invoices", "subscriptions", "customers"],
                "join_keys": ["customer_id", "invoice_id", "subscription_id"],
            },
            "ga4": {
                "tables": ["events", "sessions", "users"],
                "join_keys": ["user_pseudo_id", "session_id"],
            },
            "crm": {
                "tables": ["accounts", "contacts", "opportunities", "activities"],
                "join_keys": ["account_id", "contact_id", "opportunity_id"],
            },
        }

        selected = {}
        for source in data_sources:
            normalized = source.strip().lower()
            if normalized in templates:
                selected[normalized] = templates[normalized]

        if not selected:
            selected = templates

        return selected

warehouse_builder = WarehouseBuilder()
