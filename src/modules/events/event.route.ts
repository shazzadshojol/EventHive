import {Router} from "express";
import authMiddleware from "../../middleware/auth.middleware";
import {eventController} from "./event.controller";

const router = Router();

router.post("/", authMiddleware("organizer"), eventController.createEvent);
router.get("/", eventController.getAllEvents);
router.get("/:id", eventController.getSingleEvent);
router.patch("/:id", authMiddleware(), eventController.updateEvent);
router.delete("/:id", authMiddleware(), eventController.deleteEvent);


export const eventRouter = router;
