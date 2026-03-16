from typing import Dict, Any, List
from services.db_manager import db_manager

FINANCIAL_TABLE_KEYWORDS = ["orders", "transactions", "payments", "invoices", "subscriptions", "revenue", "sales"]

class CFOEngine:
    def __init__(self):
        pass

    def detect_financial_tables(self, schema: Dict[str, Any]) -> List[str]:
        """
        Detects tables that likely contains financial data based on keywords.
        """
        detected = []
        for table in schema.get("tables", []):
            name = table["name"].lower()
            if any(keyword in name for keyword in FINANCIAL_TABLE_KEYWORDS):
                detected.append(table["name"])
        return detected

    async def generate_cfo_report(self, db_id: str, schema: Dict[str, Any]) -> Dict[str, Any]:
        """
        Runs financial analysis and returns a structured report.
        """
        financial_tables = self.detect_financial_tables(schema)
        
        if not financial_tables:
            return {
                "summary": "No financial tables detected in the current schema.",
                "metrics": {},
                "observations": [],
                "recommendations": []
            }

        # Calculate basic metrics and trend insights.
        metrics = {}
        observations: List[str] = []
        recommendations: List[str] = []
        period_comparison: Dict[str, Any] = {
            "month_over_month": None,
            "quarter_over_quarter": None,
            "monthly_revenue": [],
        }
        try:
            # Try to get total revenue if 'orders' or 'transactions' exists
            if any(t in financial_tables for t in ["orders", "transactions"]):
                table = "orders" if "orders" in financial_tables else "transactions"
                # Check for column names like amount, price, value, revenue
                table_def = next(t for t in schema["tables"] if t["name"] == table)
                col_names = [c["name"].lower() for c in table_def["columns"]]
                amount_col = None
                date_col = None
                for c in ["amount", "value", "price", "revenue", "total"]:
                    if c in col_names:
                        amount_col = c
                        break
                for c in ["order_date", "created_at", "date", "transaction_date", "invoice_date"]:
                    if c in col_names:
                        date_col = c
                        break
                
                if amount_col:
                    res = db_manager.execute_query(db_id, f"SELECT SUM({amount_col}) as total FROM {table}")
                    total_revenue = float(res[0]["total"] or 0)
                    metrics["Total Revenue"] = f"${total_revenue:,.2f}"
                    
                    res_count = db_manager.execute_query(db_id, f"SELECT COUNT(*) as count FROM {table}")
                    total_tx = int(res_count[0]["count"] or 0)
                    metrics["Total Transactions"] = total_tx
                    
                    res_avg = db_manager.execute_query(db_id, f"SELECT AVG({amount_col}) as avg FROM {table}")
                    avg_order_value = float(res_avg[0]["avg"] or 0)
                    metrics["Average Order Value"] = f"${avg_order_value:,.2f}"

                    if total_tx > 0:
                        observations.append(f"Average transaction value is ${avg_order_value:,.2f} across {total_tx} transactions.")
                    if avg_order_value > 250:
                        observations.append("High average order value indicates premium customer behavior.")
                        recommendations.append("Protect high-value segments with retention offers and concierge support.")
                    else:
                        recommendations.append("Use bundles and cross-sell campaigns to increase average order value.")

                    if date_col:
                        monthly = db_manager.execute_query(
                            db_id,
                            (
                                f"SELECT strftime('%Y-%m', {date_col}) as period, "
                                f"SUM({amount_col}) as revenue "
                                f"FROM {table} "
                                f"WHERE {date_col} IS NOT NULL "
                                f"GROUP BY strftime('%Y-%m', {date_col}) "
                                f"ORDER BY period"
                            ),
                        )
                        period_comparison["monthly_revenue"] = monthly

                        if len(monthly) >= 2:
                            prev_rev = float(monthly[-2]["revenue"] or 0)
                            curr_rev = float(monthly[-1]["revenue"] or 0)
                            if prev_rev > 0:
                                mom = ((curr_rev - prev_rev) / prev_rev) * 100
                            else:
                                mom = None
                            period_comparison["month_over_month"] = {
                                "previous_period": monthly[-2]["period"],
                                "current_period": monthly[-1]["period"],
                                "change_percent": round(mom, 2) if mom is not None else None,
                            }

                        quarterly = db_manager.execute_query(
                            db_id,
                            (
                                f"SELECT strftime('%Y', {date_col}) || '-Q' || ((cast(strftime('%m', {date_col}) as integer) - 1) / 3 + 1) as quarter, "
                                f"SUM({amount_col}) as revenue "
                                f"FROM {table} "
                                f"WHERE {date_col} IS NOT NULL "
                                f"GROUP BY quarter "
                                f"ORDER BY quarter"
                            ),
                        )

                        if len(quarterly) >= 2:
                            prev_q = float(quarterly[-2]["revenue"] or 0)
                            curr_q = float(quarterly[-1]["revenue"] or 0)
                            qoq = ((curr_q - prev_q) / prev_q * 100) if prev_q > 0 else None
                            period_comparison["quarter_over_quarter"] = {
                                "previous_period": quarterly[-2]["quarter"],
                                "current_period": quarterly[-1]["quarter"],
                                "change_percent": round(qoq, 2) if qoq is not None else None,
                            }

                        mom = period_comparison.get("month_over_month")
                        if mom and mom.get("change_percent") is not None:
                            change = mom["change_percent"]
                            direction = "up" if change >= 0 else "down"
                            observations.append(f"Revenue is {direction} {abs(change):.2f}% month over month.")
                            if change < 0:
                                recommendations.append("Investigate demand drop-offs and reactivation campaigns for recent churn cohorts.")
                            else:
                                recommendations.append("Scale campaigns in top-performing channels while preserving margins.")
        except Exception as e:
            print(f"Error calculating metrics: {e}")

        if not observations:
            observations = [
                "Limited time-series context available; trend analysis is partially constrained.",
                "Base financial KPIs were generated from available transactional tables.",
            ]
        if not recommendations:
            recommendations = [
                "Instrument cleaner date dimensions for stronger MoM/QoQ analysis.",
                "Add product/channel dimensions to segment revenue drivers.",
            ]

        return {
            "title": "Quarterly Financial Performance Report",
            "metrics": metrics,
            "observations": observations,
            "recommendations": recommendations,
            "period_comparison": period_comparison,
            "summary": "Executive overview generated from live transactional metrics with period-over-period comparisons where date data is available."
        }

cfo_engine = CFOEngine()
