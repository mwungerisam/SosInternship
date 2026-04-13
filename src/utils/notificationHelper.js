import Notification from "../database/models/notifications.js";

/**
 * Creates a notification in the database for a specific user.
 * @param {string} userId - ID of the user to notify.
 * @param {string} title - Title of the notification.
 * @param {string} message - Detailed message.
 * @param {string} type - Type of notification (e.g., 'appointment', 'cancellation').
 */
export const createNotification = async (userId, title, message, type = 'general') => {
    try {
        await Notification.create({
            userId,
            title,
            message,
            type
        });
        console.log(`Notification created for user ${userId}: ${title}`);
    } catch (error) {
        console.error("Error creating notification:", error);
    }
};
