"use client";

import { useEffect, useState, useRef } from 'react';
import { FiBell, FiX, FiPackage, FiClock, FiCalendar, FiCheck } from 'react-icons/fi';
import getConfig from '../utils/config';

interface Notification {
  _id: string;  // MongoDB ObjectId as string
  type: string;
  message: string;
  createdAt: string;
  read: boolean;
  metadata?: {
    package?: string;
    billingType?: string;
    startDate?: string;
    endDate?: string;
  };
}

interface NotificationsProps {
  email: string;
}

export default function Notifications({ email }: NotificationsProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const notificationRef = useRef<HTMLDivElement>(null);
  const apiUrl = getConfig().BACKEND_URL;

  const fetchNotifications = async () => {
    try {
      const response = await fetch(`${apiUrl}/notifications?email=${encodeURIComponent(email)}`);
      if (!response.ok) {
        throw new Error('Failed to fetch notifications');
      }
      const data = await response.json();
      if (data.notifications) {
        setNotifications(data.notifications);
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  useEffect(() => {
    fetchNotifications();
    // Fetch notifications every minute
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, [email]);

  useEffect(() => {
    // Handle clicks outside of notification panel
    function handleClickOutside(event: MouseEvent) {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    }

    // Handle escape key
    function handleEscapeKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setShowNotifications(false);
      }
    }

    // Add event listeners
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscapeKey);

    return () => {
      // Clean up event listeners
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscapeKey);
    };
  }, []);

  const markAsRead = async (notificationId: string) => {
    try {
      setMarkingId(notificationId);
      const response = await fetch(`${apiUrl}/notifications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationId }),
      });

      if (!response.ok) {
        throw new Error('Failed to mark notification as read');
      }

      // Only remove from local state if the API call was successful
      setNotifications(prev => prev.filter(n => n._id !== notificationId));
      setMarkingId(null);
    } catch (error) {
      console.error('Error marking notification as read:', error);
      setMarkingId(null);
    }
  };

  const markAllAsRead = async () => {
    try {
      setMarkingAll(true);
      // Create an array of promises for each notification
      const promises = notifications.map(notification =>
        fetch(`${apiUrl}/notifications`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ notificationId: notification._id }),
        })
      );

      // Wait for all requests to complete
      const results = await Promise.all(promises);
      
      // Check if all requests were successful
      const allSuccessful = results.every(response => response.ok);
      
      if (allSuccessful) {
        // Only clear notifications if all requests were successful
        setNotifications([]);
      } else {
        // If some requests failed, refresh the notifications list
        await fetchNotifications();
      }
      
      setMarkingAll(false);
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      setMarkingAll(false);
      // Refresh notifications list in case of error
      await fetchNotifications();
    }
  };

  if (notifications.length === 0) {
    return null;
  }

  return (
    <div className="relative" ref={notificationRef}>
      {/* Notification Bell */}
      <button
        onClick={() => setShowNotifications(!showNotifications)}
        className="relative p-2 text-white hover:bg-[#232136] rounded-lg transition-colors"
        aria-label={`${notifications.length} unread notifications`}
      >
        <FiBell size={20} />
        <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center bg-[#F63689] text-white text-xs rounded-full font-medium">
          {notifications.length}
        </span>
      </button>

      {/* Notifications Panel - Mobile Overlay */}
      {showNotifications && (
        <div className="fixed inset-0 bg-black/50 z-50 md:hidden" onClick={() => setShowNotifications(false)} data-modal="true" />
      )}

      {/* Notifications Panel */}
      {showNotifications && (
        <div
          data-modal="true"
          className={`
          fixed md:absolute
          inset-x-0 bottom-0 md:inset-auto
          md:right-0 md:mt-3 md:w-80
          bg-[#18171C] rounded-t-xl md:rounded-xl
          z-50 overflow-hidden
          transition-transform duration-200 ease-out
          ${showNotifications ? 'translate-y-0' : 'translate-y-full md:translate-y-0'}
        `}>
          {/* Header */}
          <div className="sticky top-0 px-4 py-3 bg-[#232136] flex items-center justify-between">
            <h3 className="text-white font-medium text-sm">Notifications</h3>
            <div className="flex items-center gap-3">
              <button
                onClick={markAllAsRead}
                disabled={markingAll}
                className={`text-xs ${markingAll ? 'text-green-400' : 'text-gray-400 hover:text-white'} transition-colors`}
              >
                {markingAll ? 'Marking all...' : 'Mark all as read'}
              </button>
              <button
                onClick={() => setShowNotifications(false)}
                className="md:hidden text-gray-400 hover:text-white p-1"
                aria-label="Close notifications"
              >
                <FiX size={20} />
              </button>
            </div>
          </div>

          {/* Notifications List */}
          <div
            className="max-h-[min(85dvh,400px)] md:max-h-[400px] overflow-y-auto overflow-x-hidden overscroll-contain scrollbar-thin scrollbar-thumb-[#2F2F2F] scrollbar-track-transparent"
            style={{ WebkitOverflowScrolling: "touch", touchAction: "pan-y" }}
          >
            {notifications.map((notification) => (
              <div
                key={notification._id}
                className="relative group"
              >
                <div className="p-4 bg-[#18171C]">
                  {/* Main Content */}
                  <div className="pr-6">
                    {/* Message */}
                    <div className="flex items-start justify-between">
                      <p className="text-white text-sm leading-relaxed mb-4">{notification.message}</p>
                      <button
                        onClick={() => markAsRead(notification._id)}
                        disabled={markingId === notification._id || markingAll}
                        className={`text-gray-500 hover:text-white transition-colors p-1 -mr-2 ${
                          markingId === notification._id ? 'text-green-400' : ''
                        }`}
                        title="Mark as read"
                        aria-label="Mark notification as read"
                      >
                        {markingId === notification._id ? <FiCheck size={16} /> : <FiX size={16} />}
                      </button>
                    </div>

                    {/* Metadata */}
                    {notification.metadata && (
                      <div className="space-y-2">
                        {notification.metadata.package && (
                          <div className="flex items-center text-xs text-gray-400">
                            <FiPackage className="mr-2 flex-shrink-0" />
                            <span>Package: </span>
                            <span className="ml-1 text-[#A146E6]">{notification.metadata.package}</span>
                          </div>
                        )}
                        {notification.metadata.billingType && (
                          <div className="flex items-center text-xs text-gray-400">
                            <FiClock className="mr-2 flex-shrink-0" />
                            <span>Billing: </span>
                            <span className="ml-1 text-gray-300">{notification.metadata.billingType}</span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Timestamp */}
                    <div className="flex items-center mt-3 text-xs text-gray-500">
                      <FiCalendar className="mr-1.5 flex-shrink-0" />
                      {new Date(notification.createdAt).toLocaleString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="sticky bottom-0 px-4 py-2.5 bg-[#232136] text-center">
            <button
              onClick={() => setShowNotifications(false)}
              className="w-full text-xs text-gray-400 hover:text-white transition-colors font-medium py-1"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
} 