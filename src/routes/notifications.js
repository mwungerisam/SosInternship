import express from 'express';
import { getMyNotifications, markAsRead, deleteNotification, getAllNotifications } from '../controller/notifications.js';
import protect, { restrictTo } from '../middleware/auth.js';

const NotificationRoutes = express.Router();

NotificationRoutes.get("/api/notifications/mine", protect, getMyNotifications);
NotificationRoutes.put("/api/notifications/:id/read", protect, markAsRead);
NotificationRoutes.delete("/api/notifications/:id", protect, deleteNotification);

// Admin routes
NotificationRoutes.get("/api/notifications", protect, restrictTo('admin'), getAllNotifications);

export default NotificationRoutes;
