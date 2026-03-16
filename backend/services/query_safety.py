import sqlglot
from sqlglot import exp

def is_query_safe(sql_query: str) -> bool:
    """
    Checks if a query is safe to execute (single read-only SELECT statement).
    Prevents multi-statement and all mutating/DDL operations.
    """
    try:
        parsed = sqlglot.parse(sql_query)
        if len(parsed) != 1:
            return False

        statement = parsed[0]

        forbidden_node_names = [
            "Insert",
            "Update",
            "Delete",
            "Create",
            "Drop",
            "Alter",
            "Truncate",
            "Merge",
            "Command",
            "Grant",
            "Revoke",
        ]
        forbidden_nodes = [getattr(exp, name, None) for name in forbidden_node_names]
        forbidden_nodes = [node for node in forbidden_nodes if node is not None]

        if any(statement.find(node_type) for node_type in forbidden_nodes):
            return False

        # Allow SELECT roots and SELECT wrapped in WITH/UNION/subqueries.
        has_select = statement.find(exp.Select) is not None
        if not has_select:
            return False

        # Ensure top-level statement shape is still read-only SQL.
        allowed_roots = (exp.Select, exp.With, exp.Union, exp.Subquery, exp.Paren)
        if not isinstance(statement, allowed_roots):
            return False

        return True
    except Exception:
        return False

def sanitize_query(sql_query: str) -> str:
    """
    Optional: clean up or format the query.
    """
    return sql_query.strip()
