import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

/* eslint-disable @typescript-eslint/no-explicit-any */

// Store a new database upload
export const storeDatabase = mutation({
  args: {
    filename: v.string(),
    db_id: v.string(),
    schema: v.any(),
  },
  handler: async (ctx: any, args: any) => {
    const id = await ctx.db.insert("databases", {
      filename: args.filename,
      db_id: args.db_id,
      schema: args.schema,
      createdAt: Date.now(),
    });
    return id;
  },
});

// Get all databases
export const getDatabases = query({
  handler: async (ctx: any) => {
    return await ctx.db.query("databases").order("desc").collect();
  },
});

// Store a query
export const storeQuery = mutation({
  args: {
    db_id: v.string(),
    question: v.string(),
    sql: v.string(),
  },
  handler: async (ctx: any, args: any) => {
    return await ctx.db.insert("queries", {
      db_id: args.db_id,
      question: args.question,
      sql: args.sql,
      createdAt: Date.now(),
    });
  },
});

// Get queries for a specific database
export const getQueries = query({
  args: { db_id: v.string() },
  handler: async (ctx: any, args: any) => {
    return await ctx.db
      .query("queries")
      .filter((q: any) => q.eq(q.field("db_id"), args.db_id))
      .order("desc")
      .collect();
  },
});
