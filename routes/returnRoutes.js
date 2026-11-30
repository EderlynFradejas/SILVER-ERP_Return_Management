import express from "express";
import {
    returnDashboard, newReturnPage, createReturn, listReturns, returnDetails,
    approveReturn, rejectReturn, completeReturn, reportsPage
} from "../controllers/returnController.js";

const router = express.Router();

router.get("/", returnDashboard);
router.get("/new", newReturnPage);
router.post("/", createReturn);
router.get("/all", listReturns);
router.get("/reports", reportsPage);

router.get("/:id(\\d+)", returnDetails);
router.post("/:id(\\d+)/approve", approveReturn);
router.post("/:id(\\d+)/reject", rejectReturn);
router.post("/:id(\\d+)/complete", completeReturn);

export default router;