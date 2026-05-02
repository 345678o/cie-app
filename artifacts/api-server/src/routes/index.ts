import { Router, type IRouter } from "express";
import healthRouter from "./health";
import usersRouter from "./users";
import departmentsRouter from "./departments";
import verticalsRouter from "./verticals";
import tasksRouter from "./tasks";
import announcementsRouter from "./announcements";
import notificationsRouter from "./notifications";
import dashboardRouter from "./dashboard";
import attendanceRouter from "./attendance";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/users", usersRouter);
router.use("/departments", departmentsRouter);
router.use("/verticals", verticalsRouter);
router.use("/tasks", tasksRouter);
router.use("/announcements", announcementsRouter);
router.use("/notifications", notificationsRouter);
router.use("/dashboard", dashboardRouter);
router.use("/attendance", attendanceRouter);

export default router;
