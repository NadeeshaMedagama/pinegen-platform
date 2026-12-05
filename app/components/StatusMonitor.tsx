"use client"

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wifi, WifiOff, Clock, AlertCircle, CheckCircle, Activity } from 'lucide-react';

interface StatusData {
  isOnline: boolean;
  responseTime?: number;
  statusCode?: number;
  contentType?: string;
  contentLength?: number;
  error?: string;
  timestamp: string;
  currentDowntime?: {
    startTime: string;
    duration: number;
  };
  uptimePercentage?: number;
  statusChanges?: Array<{
    timestamp: string;
    type: 'up' | 'down';
  }>;
}

const StatusMonitor: React.FC = () => {
  const [statusData, setStatusData] = useState<StatusData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);

  const checkStatus = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/status/check');
      const result = await response.json();
      
      if (result.success) {
        setStatusData(result.data);
        setLastChecked(new Date());
      }
    } catch (error) {
      console.error('Error checking status:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDuration = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ${hours % 24}h ${minutes % 60}m`;
    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  useEffect(() => {
    checkStatus();
    
    // Check status every 30 seconds
    const interval = setInterval(checkStatus, 30000);
    
    return () => clearInterval(interval);
  }, []);

  if (loading && !statusData) {
    return (
      <div className="flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
        <span className="ml-2 text-sm text-gray-600">Checking status...</span>
      </div>
    );
  }

  if (!statusData) {
    return null;
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6 max-w-md mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Site Status</h3>
        <div className="flex items-center space-x-2">
          <Activity className="w-4 h-4 text-gray-400" />
          <span className="text-xs text-gray-500">
            {lastChecked ? `Last checked: ${lastChecked.toLocaleTimeString()}` : 'Checking...'}
          </span>
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={statusData.isOnline ? 'online' : 'offline'}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.3 }}
          className={`flex items-center space-x-3 p-4 rounded-lg ${
            statusData.isOnline 
              ? 'bg-green-50 border border-green-200' 
              : 'bg-red-50 border border-red-200'
          }`}
        >
          {statusData.isOnline ? (
            <>
              <CheckCircle className="w-6 h-6 text-green-500" />
              <div className="flex-1">
                <div className="flex items-center space-x-2">
                  <Wifi className="w-4 h-4 text-green-500" />
                  <span className="font-medium text-green-800">Online</span>
                </div>
                {statusData.responseTime && (
                  <p className="text-sm text-green-600">
                    Response time: {statusData.responseTime}ms
                  </p>
                )}
                {statusData.statusCode && (
                  <p className="text-sm text-green-600">
                    Status code: {statusData.statusCode}
                  </p>
                )}
              </div>
            </>
          ) : (
            <>
              <AlertCircle className="w-6 h-6 text-red-500" />
              <div className="flex-1">
                <div className="flex items-center space-x-2">
                  <WifiOff className="w-4 h-4 text-red-500" />
                  <span className="font-medium text-red-800">Offline</span>
                </div>
                {statusData.error && (
                  <p className="text-sm text-red-600">{statusData.error}</p>
                )}
                {statusData.statusCode && (
                  <p className="text-sm text-red-600">
                    Status code: {statusData.statusCode}
                  </p>
                )}
              </div>
            </>
          )}
        </motion.div>
      </AnimatePresence>

      {statusData.currentDowntime && (
        <div className="mt-4 p-3 bg-orange-50 border border-orange-200 rounded-lg">
          <div className="flex items-center space-x-2 mb-2">
            <Clock className="w-4 h-4 text-orange-500" />
            <span className="text-sm font-medium text-orange-800">Current Downtime</span>
          </div>
          <div className="text-sm text-orange-700">
            <p>Started: {formatDate(statusData.currentDowntime.startTime)}</p>
            <p>Duration: {formatDuration(statusData.currentDowntime.duration)}</p>
          </div>
        </div>
      )}

      {statusData.uptimePercentage !== undefined && (
        <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-blue-800">Uptime (7 days)</span>
            <span className="text-lg font-bold text-blue-900">
              {statusData.uptimePercentage.toFixed(2)}%
            </span>
          </div>
        </div>
      )}

      <button
        onClick={checkStatus}
        disabled={loading}
        className="mt-4 w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200"
      >
        {loading ? 'Checking...' : 'Check Status Now'}
      </button>
    </div>
  );
};

export default StatusMonitor; 