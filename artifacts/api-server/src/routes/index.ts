import { Router, type IRouter } from "express";
import healthRouter from "./health";
import packagesRouter from "./packages";
import ordersRouter from "./orders";
import adminRouter from "./admin";
import authRouter from "./auth";
import adminAuthRouter from "./adminAuth";
import ownerRouter from "./owner";
import paymentRouter from "./payment";
import productsRouter from "./products";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(adminAuthRouter);
router.use(packagesRouter);
router.use(ordersRouter);
router.use(adminRouter);
router.use(ownerRouter);
router.use(paymentRouter);
router.use(productsRouter);

export default router;
