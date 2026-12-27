import { act, renderHook } from '@testing-library/react';
import { useAdminNotifications } from '@/hooks/useAdminNotifications';

describe('useAdminNotifications fallback polling', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(global, 'fetch').mockImplementation(async () =>
      Response.json({
        success: true,
        data: { notifications: [], total: 0, unreadCount: 3 },
      })
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('skips hidden ticks and refreshes the badge immediately on return', async () => {
    const visibility = jest.spyOn(document, 'visibilityState', 'get');
    visibility.mockReturnValue('visible');
    const { result, unmount } = renderHook(() =>
      useAdminNotifications({ clinicId: 'clinic-a', enabled: true, limit: 0 })
    );
    await act(() => jest.advanceTimersByTimeAsync(0));
    expect(result.current.unreadCount).toBe(3);
    expect(fetch).toHaveBeenCalledTimes(1);
    jest.mocked(fetch).mockClear();

    visibility.mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    await act(() => jest.advanceTimersByTimeAsync(10 * 60_000));
    expect(fetch).not.toHaveBeenCalled();

    visibility.mockReturnValue('visible');
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith(
      '/api/admin/notifications?clinic_id=clinic-a&include_count=true&limit=0',
      expect.objectContaining({ cache: 'no-store' })
    );
    await act(() => jest.advanceTimersByTimeAsync(60_000));
    expect(fetch).toHaveBeenCalledTimes(2);

    unmount();
    document.dispatchEvent(new Event('visibilitychange'));
    await jest.advanceTimersByTimeAsync(60_000);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('does not poll or refresh on return when disabled', async () => {
    jest.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    renderHook(() =>
      useAdminNotifications({ clinicId: 'clinic-a', enabled: false })
    );
    document.dispatchEvent(new Event('visibilitychange'));
    await act(() => jest.advanceTimersByTimeAsync(60_000));
    expect(fetch).not.toHaveBeenCalled();
  });
});
