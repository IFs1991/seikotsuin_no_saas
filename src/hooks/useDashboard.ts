'use client';

import { useState, useEffect, useCallback } from 'react';
import { DashboardData } from '../types/api';
import {
  api,
  isSuccessResponse,
  isErrorResponse,
  handleApiError,
} from '../lib/api-client';
import { logger } from '@/lib/logger';

interface UseDashboardReturn {
  dashboardData: DashboardData | null;
  loading: boolean;
  error: string | null;
  handleQuickAction: (action: string) => void;
  refetch: () => Promise<void>;
}

const useDashboard = (clinicId?: string | null): UseDashboardReturn => {
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(
    null
  );
  const [loading, setLoading] = useState<boolean>(Boolean(clinicId));
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async (): Promise<void> => {
    if (!clinicId) {
      setDashboardData(null);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await api.dashboard.get(clinicId);

      if (isSuccessResponse(response)) {
        setDashboardData(response.data as DashboardData);
        setError(null);
      } else if (isErrorResponse(response)) {
        setDashboardData(null);
        setError(handleApiError(response.error));
      }
    } catch (err) {
      logger.error('Failed to fetch dashboard data:', err);
      setDashboardData(null);
      setError('ダッシュボードデータの取得に失敗しました');
    } finally {
      setLoading(false);
    }
  }, [clinicId]);

  useEffect(() => {
    fetchData();

    // 表示中は5分ごとに、非表示から戻ったときはすぐに更新する。
    const refreshIfVisible = () => {
      if (!document.hidden) {
        void fetchData();
      }
    };

    const updateTimer = setInterval(refreshIfVisible, 300000);
    document.addEventListener('visibilitychange', refreshIfVisible);

    return () => {
      clearInterval(updateTimer);
      document.removeEventListener('visibilitychange', refreshIfVisible);
    };
  }, [clinicId, fetchData]);

  const handleQuickAction = useCallback((action: string): void => {
    // クイックアクションの処理を実装
    try {
      switch (action) {
        case 'daily-report':
          window.location.href = '/daily-reports';
          break;
        case 'appointments':
          window.location.href = '/reservations';
          break;
        case 'ai-chat':
          window.location.href = '/chat';
          break;
        default:
          logger.warn('Unknown quick action:', action);
      }
    } catch (err) {
      logger.error('Failed to handle quick action:', err);
    }
  }, []);

  return {
    dashboardData,
    loading,
    error,
    handleQuickAction,
    refetch: fetchData,
  };
};

export default useDashboard;
