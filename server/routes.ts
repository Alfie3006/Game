import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Seed data
  const existingScores = await storage.getTopScores();
  if (existingScores.length === 0) {
    await storage.createScore({ playerName: "AlgoMaster", score: 5000, level: 5 });
    await storage.createScore({ playerName: "PixelPusher", score: 3500, level: 3 });
    await storage.createScore({ playerName: "GridRunner", score: 2000, level: 2 });
    await storage.createScore({ playerName: "Newbie", score: 500, level: 1 });
  }

  app.get(api.scores.list.path, async (req, res) => {
    const topScores = await storage.getTopScores();
    res.json(topScores);
  });

  app.post(api.scores.create.path, async (req, res) => {
    try {
      const input = api.scores.create.input.parse(req.body);
      const score = await storage.createScore(input);
      res.status(201).json(score);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      throw err;
    }
  });

  return httpServer;
}
