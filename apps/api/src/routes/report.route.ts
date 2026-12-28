import express from "express";
import { validateData } from "../middlewares/validateData.middleware.js";
import { createReport } from "@odiano/shared";
import { create, getAll, process, takeAction } from "../controllers/report.controller.js";
import requireValidSession from "../middlewares/requireValidSession.middleware.js";

const router = express.Router();

router.get("/", getAll);
router.post("/create", requireValidSession, validateData(createReport), create);
router.patch("/:id/process", requireValidSession, process);
router.patch("/:id/take-action", requireValidSession, takeAction);

export default router;