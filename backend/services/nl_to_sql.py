from typing import Dict, Any

class NLToSQLService:
    def __init__(self):
        # In a real scenario, we'd load SQLCoder here
        # self.model = load_model("SQLCoder")
        pass

    async def generate_sql(self, question: str, schema: Dict[str, Any]) -> str:
        """
        Generates SQL from natural language using the database schema.
        """
        # Mocking the NL -> SQL translation for development
        # In production, this would use the LLM
        
        prompt = self._build_prompt(question, schema)
        print(f"Prompt sent to model:\n{prompt}")
        
        # Simple heuristic or simulated response for common questions
        lower_q = question.lower()
        if "total" in lower_q and "revenue" in lower_q:
            table_names = [t["name"] for t in schema.get("tables", [])]
            if "orders" in table_names:
                return "SELECT SUM(amount) FROM orders;"
            elif "transactions" in table_names:
                return "SELECT SUM(value) FROM transactions;"
        
        return "SELECT * FROM " + schema["tables"][0]["name"] + " LIMIT 10;"

    def _build_prompt(self, question: str, schema: Dict[str, Any]) -> str:
        schema_str = "### Database Schema\n"
        for table in schema.get("tables", []):
            cols = ", ".join([c["name"] for c in table["columns"]])
            schema_str += f"Table: {table['name']}({cols})\n"
        
        prompt = f"{schema_str}\n### Question\n{question}\n\n### SQL\n"
        return prompt

nl_to_sql_service = NLToSQLService()
