import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // Store uploaded database metadata
  databases: defineTable({
    filename: v.string(),
    db_id: v.string(),
    schema: v.any(), // Store parsed schema JSON
    userId: v.optional(v.string()),
    createdAt: v.number(),
  }),
  
  // Store query history for the AI Data Analyst
  queries: defineTable({
    db_id: v.string(),
    question: v.string(),
    sql: v.string(),
    userId: v.optional(v.string()),
    createdAt: v.number(),
  }),

  // Store AI CFO Reports
  cfo_reports: defineTable({
    db_id: v.string(),
    report: v.any(),
    createdAt: v.number(),
  }),

  // Store Warehouse Designs
  warehouse_designs: defineTable({
    business_description: v.string(),
    design: v.any(),
    createdAt: v.number(),
  }),
});
