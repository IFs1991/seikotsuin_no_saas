/** @jest-environment jsdom */

// =================================================================
// useDashboard Hook Tests - ダッシュボードフックのテスト
// =================================================================

import { renderHook, waitFor } from '@testing-library/react';
import { act } from 'react';
import useDashboard from '../../hooks/useDashboard';
import * as apiClient from '../../lib/api-client';
import { logger } from '@/lib/logger';

jest.mock('../../lib/api-client');
jest.mock('@/lib/logger', () => ({
  logger: {
    error: jest.fn(),
    warn: jest.fn(),
  },
}));
const mockApi = apiClient as jest.Mocked<typeof apiClient>;
const loggerMock = jest.mocked(logger);

// Mock window.location
const mockLocation = {
  href: '',
};
Object.defineProperty(window, 'location', {
  value: mockLocation,
  writable: true,
});

describe('useDashboard', () => {
  const mockClinicId = '123e4567-e89b-12d3-a456-426614174000';
  const mockDashboardData = {
    dailyData: {
      revenue: 50000,
      patients: 25,
      insuranceRevenue: 30000,
      privateRevenue: 20000,
    },
    aiComment: {
      id: 'comment-1',
      summary: 'Test summary',
      highlights: ['Good performance'],
      improvements: ['可以改进'],
      suggestions: ['Continue current strategy'],
      created_at: '2024-01-15T10:00:00Z',
    },
    revenueChartData: [
      { name: '2024-01-14', 総売上: 45000, 保険診療: 27000, 自費診療: 18000 },
      { name: '2024-01-15', 総売上: 50000, 保険診療: 30000, 自費診療: 20000 },
    ],
    heatmapData: [
      { hour_of_day: 9, day_of_week: 1, visit_count: 5, avg_revenue: 2000 },
      { hour_of_day: 10, day_of_week: 1, visit_count: 8, avg_revenue: 2500 },
    ],
    alerts: ['高い収益を記録しました'],
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockLocation.href = '';
    mockApi.isSuccessResponse.mockImplementation(
      response => response.success === true && response.data !== undefined
    );
    mockApi.isErrorResponse.mockImplementation(
      response => response.success === false && response.error !== undefined
    );
    mockApi.handleApiError.mockImplementation(error => error.message);
    (mockApi.api.dashboard.get as jest.Mock).mockReset();
  });

  it('should fetch dashboard data successfully', async () => {
    (mockApi.api.dashboard.get as jest.Mock).mockResolvedValueOnce({
      success: true,
      data: mockDashboardData,
    });

    const { result } = renderHook(() => useDashboard(mockClinicId));

    expect(result.current.loading).toBe(true);
    expect(result.current.dashboardData).toBeNull();

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.dashboardData).toEqual(mockDashboardData);
    expect(result.current.error).toBeNull();
    expect(mockApi.api.dashboard.get).toHaveBeenCalledWith(mockClinicId);
  });

  it('should handle API error', async () => {
    const mockError = {
      code: 'CLINIC_NOT_FOUND',
      message: '店舗が見つかりません',
      timestamp: '2024-01-15T10:00:00Z',
    };

    (mockApi.api.dashboard.get as jest.Mock).mockResolvedValueOnce({
      success: false,
      error: mockError,
    });

    mockApi.handleApiError.mockReturnValueOnce('店舗が見つかりません');

    const { result } = renderHook(() => useDashboard(mockClinicId));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.dashboardData).toBeNull();
    expect(result.current.error).toBe('店舗が見つかりません');
  });

  it('should handle network error', async () => {
    (mockApi.api.dashboard.get as jest.Mock).mockRejectedValueOnce(
      new Error('Network error')
    );

    const { result } = renderHook(() => useDashboard(mockClinicId));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBe(
      'ダッシュボードデータの取得に失敗しました'
    );
  });

  it('should handle missing clinic ID', async () => {
    const { result } = renderHook(() => useDashboard(null));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBeNull();
    expect(mockApi.api.dashboard.get).not.toHaveBeenCalled();
  });

  it('should refetch data when refetch is called', async () => {
    (mockApi.api.dashboard.get as jest.Mock).mockResolvedValue({
      success: true,
      data: mockDashboardData,
    });

    const { result } = renderHook(() => useDashboard(mockClinicId));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(mockApi.api.dashboard.get).toHaveBeenCalledTimes(1);

    await act(async () => {
      await result.current.refetch();
    });

    expect(mockApi.api.dashboard.get).toHaveBeenCalledTimes(2);
  });

  it('skips hidden polls and refreshes immediately on return and every five visible minutes', async () => {
    jest.useFakeTimers();
    const hidden = jest.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    const get = jest.mocked(mockApi.api.dashboard.get);
    get.mockResolvedValue({ success: true, data: mockDashboardData });

    try {
      const { result, unmount } = renderHook(() => useDashboard(mockClinicId));
      await waitFor(() => expect(result.current.loading).toBe(false));
      expect(get).toHaveBeenCalledTimes(1);
      get.mockClear();

      await act(async () => {
        await jest.advanceTimersByTimeAsync(60 * 60 * 1000);
      });
      expect(get).not.toHaveBeenCalled();

      hidden.mockReturnValue(false);
      await act(async () => {
        document.dispatchEvent(new Event('visibilitychange'));
      });
      expect(get).toHaveBeenCalledTimes(1);
      expect(get).toHaveBeenCalledWith(mockClinicId);

      await act(async () => {
        await jest.advanceTimersByTimeAsync(5 * 60 * 1000);
      });
      expect(get).toHaveBeenCalledTimes(2);
      unmount();
      document.dispatchEvent(new Event('visibilitychange'));
      jest.advanceTimersByTime(5 * 60 * 1000);
      expect(get).toHaveBeenCalledTimes(2);
    } finally {
      hidden.mockRestore();
      jest.useRealTimers();
    }
  });

  it('should fetch again when clinicId changes', async () => {
    (mockApi.api.dashboard.get as jest.Mock)
      .mockResolvedValueOnce({
        success: true,
        data: mockDashboardData,
      })
      .mockResolvedValueOnce({
        success: true,
        data: {
          ...mockDashboardData,
          alerts: ['別院のデータ'],
        },
      });

    const { result, rerender } = renderHook(
      ({ clinicId }: { clinicId: string | null }) => useDashboard(clinicId),
      { initialProps: { clinicId: mockClinicId } }
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    rerender({ clinicId: '223e4567-e89b-12d3-a456-426614174000' });

    await waitFor(() => {
      expect(mockApi.api.dashboard.get).toHaveBeenCalledTimes(2);
    });

    expect(mockApi.api.dashboard.get).toHaveBeenNthCalledWith(
      2,
      '223e4567-e89b-12d3-a456-426614174000'
    );
  });

  describe('handleQuickAction', () => {
    it('should navigate to daily reports', async () => {
      (mockApi.api.dashboard.get as jest.Mock).mockResolvedValueOnce({
        success: true,
        data: mockDashboardData,
      });

      const { result } = renderHook(() => useDashboard(mockClinicId));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      act(() => {
        result.current.handleQuickAction('daily-report');
      });

      expect(mockLocation.href).toBe('/daily-reports');
    });

    it('should navigate to reservations page', async () => {
      (mockApi.api.dashboard.get as jest.Mock).mockResolvedValueOnce({
        success: true,
        data: mockDashboardData,
      });

      const { result } = renderHook(() => useDashboard(mockClinicId));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      act(() => {
        result.current.handleQuickAction('appointments');
      });

      expect(mockLocation.href).toBe('/reservations');
    });

    it('should navigate to chat page', async () => {
      (mockApi.api.dashboard.get as jest.Mock).mockResolvedValueOnce({
        success: true,
        data: mockDashboardData,
      });

      const { result } = renderHook(() => useDashboard(mockClinicId));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      act(() => {
        result.current.handleQuickAction('ai-chat');
      });

      expect(mockLocation.href).toBe('/chat');
    });

    it('should handle unknown action', async () => {
      (mockApi.api.dashboard.get as jest.Mock).mockResolvedValueOnce({
        success: true,
        data: mockDashboardData,
      });

      const { result } = renderHook(() => useDashboard(mockClinicId));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      act(() => {
        result.current.handleQuickAction('unknown-action');
      });

      expect(loggerMock.warn).toHaveBeenCalledWith(
        'Unknown quick action:',
        'unknown-action'
      );
      expect(mockLocation.href).toBe('');
    });
  });
});
