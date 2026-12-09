import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PublicBookingForm } from '@/app/(public)/booking/[clinic_id]/page';
import { reservationCreateSchema } from '@/app/api/public/schema';
import type { PublicBookingFormSettings } from '@/lib/booking-form/settings';
import { toJSTDateString } from '@/lib/jst';

const mockLiffIsInClient = jest.fn();
const mockLiffInit = jest.fn();
const mockLiffGetIDToken = jest.fn();
const mockLiffGetProfile = jest.fn();

jest.mock('@line/liff', () => ({
  __esModule: true,
  default: {
    isInClient: () => mockLiffIsInClient(),
    init: (options: unknown) => mockLiffInit(options),
    getIDToken: () => mockLiffGetIDToken(),
    getProfile: () => mockLiffGetProfile(),
  },
}));

const CLINIC_ID = '00000000-0000-0000-0000-000000000101';
const MENU_ID = '00000000-0000-0000-0000-000000000201';
const STAFF_ID = '00000000-0000-0000-0000-000000000301';
const RESERVATION_ID = '00000000-0000-0000-0000-000000000401';
const CAMPAIGN_ID = '00000000-0000-4000-8000-000000000501';
const AVAILABILITY_EVENT_ID = '00000000-0000-4000-8000-000000000601';
const AVAILABILITY_EVENT_DATE = toJSTDateString();
const AVAILABILITY_EVENT_DATETIME = `${AVAILABILITY_EVENT_DATE}T01:00:00.000Z`;

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const defaultBookingFormData = (): PublicBookingFormSettings => ({
  fields: {
    nameKana: { enabled: false, required: false },
    phone: { enabled: true, required: true },
    email: { enabled: true, required: false },
    birthDate: { enabled: false, required: false },
    gender: { enabled: false, required: false },
    notes: { enabled: true, required: false },
  },
  staffSelection: 'optional',
  questions: [],
  consents: [],
  completionMessage: '',
});

describe('PublicBookingForm wizard', () => {
  let fetchMock: jest.SpiedFunction<typeof fetch>;
  let bookingFormData: PublicBookingFormSettings;
  let menuPrice: number | null;
  let nominationFee: number;
  let bookingFormStatus: number;
  let availabilityEventStatus: number;
  let queuedReservationResponses: Response[];
  let handoffDisplayPolicy: 'general_catalog' | 'restricted_catalog';

  beforeEach(() => {
    bookingFormData = defaultBookingFormData();
    menuPrice = 5000;
    nominationFee = 0;
    bookingFormStatus = 200;
    availabilityEventStatus = 200;
    queuedReservationResponses = [];
    handoffDisplayPolicy = 'general_catalog';
    mockLiffIsInClient.mockReturnValue(true);
    mockLiffInit.mockResolvedValue(undefined);
    mockLiffGetIDToken.mockReturnValue(null);
    mockLiffGetProfile.mockResolvedValue({ displayName: 'LINE 太郎' });
    fetchMock = jest.spyOn(global, 'fetch');
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input), 'http://localhost');

      if (url.pathname === '/api/public/yoi') {
        if (
          new Headers(init?.headers).get('X-Yoi-Handoff') === 'revoked-handoff'
        ) {
          return jsonResponse(
            { success: false, error: '掲載または予約枠を利用できません' },
            404
          );
        }
        expect(new Headers(init?.headers).get('X-Yoi-Handoff')).toBe(
          'synthetic-handoff'
        );
        return jsonResponse({
          success: true,
          data: {
            clinic_name: '掲載に同意した店舗',
            display_policy: handoffDisplayPolicy,
            menu: {
              id: MENU_ID,
              name: '掲載メニュー',
              duration_minutes: 60,
              price: menuPrice,
            },
            resource: null,
            date: AVAILABILITY_EVENT_DATE,
            time: '10:00',
          },
        });
      }

      if (url.pathname === '/api/public/menus') {
        return jsonResponse({
          success: true,
          data: {
            clinic_name: 'テスト整骨院',
            menus: [
              {
                id: MENU_ID,
                name: '標準施術',
                description: '肩こりや腰痛の相談',
                price: menuPrice,
                duration_minutes: 60,
                category: 'treatment',
                is_insurance_applicable: false,
              },
            ],
          },
        });
      }

      if (url.pathname === '/api/public/resources') {
        return jsonResponse({
          success: true,
          data: {
            clinic_name: 'テスト整骨院',
            resources: [
              {
                id: STAFF_ID,
                name: '田中先生',
                type: 'staff',
                max_concurrent: 1,
                nomination_fee: nominationFee,
              },
            ],
          },
        });
      }

      if (url.pathname === '/api/public/booking-form') {
        if (bookingFormStatus !== 200) {
          return jsonResponse(
            { success: false, error: 'Failed to load booking form settings' },
            bookingFormStatus
          );
        }

        return jsonResponse({
          success: true,
          data: bookingFormData,
        });
      }

      if (url.pathname === '/api/public/availability') {
        const date = url.searchParams.get('date_from') ?? '2026-07-05';
        return jsonResponse({
          success: true,
          data: {
            slot_minutes: 30,
            days: [
              {
                date,
                is_closed: false,
                slots: [
                  {
                    start: '10:00',
                    available: true,
                    resource_ids: [STAFF_ID],
                  },
                  {
                    start: '10:30',
                    available: false,
                    resource_ids: [],
                  },
                ],
              },
            ],
          },
        });
      }

      if (
        url.pathname ===
        `/api/public/staff-availability-events/${AVAILABILITY_EVENT_ID}`
      ) {
        if (availabilityEventStatus !== 200) {
          return jsonResponse(
            {
              success: false,
              error: 'この空き枠は予約済み、取消済み、または期限切れです',
            },
            availabilityEventStatus
          );
        }
        return jsonResponse({
          success: true,
          data: {
            eventId: AVAILABILITY_EVENT_ID,
            staffId: STAFF_ID,
            staffName: '田中先生',
            availableDatetime: AVAILABILITY_EVENT_DATETIME,
          },
        });
      }

      if (
        url.pathname === '/api/public/reservations' &&
        init?.method === 'POST'
      ) {
        const queuedResponse = queuedReservationResponses.shift();
        if (queuedResponse) {
          return queuedResponse;
        }

        return jsonResponse(
          {
            success: true,
            data: {
              reservation_id: RESERVATION_ID,
              clinic_name: 'テスト整骨院',
              menu_name: '標準施術',
              start_time: '2026-07-05T01:00:00.000Z',
              end_time: '2026-07-05T02:00:00.000Z',
              status: 'unconfirmed',
              resource_id: STAFF_ID,
              is_staff_requested: false,
            },
          },
          201
        );
      }

      return jsonResponse({ success: false, error: 'not found' }, 404);
    });
  });

  afterEach(() => {
    fetchMock.mockRestore();
    mockLiffIsInClient.mockReset();
    mockLiffInit.mockReset();
    mockLiffGetIDToken.mockReset();
    mockLiffGetProfile.mockReset();
    Reflect.deleteProperty(window, 'turnstile');
    document.getElementById('cloudflare-turnstile-api')?.remove();
  });

  it('同じ店舗の別リンクに移ると前の掲載条件を破棄して再検証する', async () => {
    const originalUrl = window.location.href;
    try {
      window.history.replaceState(null, '', '#h=synthetic-handoff');
      bookingFormData.atomic_pricing = true;
      render(<PublicBookingForm clinicId={CLINIC_ID} />);
      await screen.findByPlaceholderText('山田 太郎');
      act(() => {
        window.history.replaceState(null, '', '#h=revoked-handoff');
        window.dispatchEvent(new HashChangeEvent('hashchange'));
      });
      expect(
        await screen.findByText('掲載または予約枠を利用できません')
      ).toBeInTheDocument();
      expect(
        screen.queryByPlaceholderText('山田 太郎')
      ).not.toBeInTheDocument();
      expect(getReservationPostCalls(fetchMock)).toHaveLength(0);
    } finally {
      window.history.replaceState(null, '', originalUrl);
    }
  });

  it.each([
    { policy: 'restricted_catalog' as const, price: null, canSubmit: true },
    { policy: 'general_catalog' as const, price: 0, canSubmit: true },
    { policy: 'general_catalog' as const, price: null, canSubmit: false },
  ])(
    '署名付き掲載からの予約は公開条件と料金で受付を判定する ($policy, $price)',
    async ({ policy, price, canSubmit }) => {
      const originalUrl = window.location.href;
      try {
        window.history.replaceState(null, '', '#h=synthetic-handoff');
        bookingFormData.atomic_pricing = true;
        handoffDisplayPolicy = policy;
        menuPrice = price;
        const user = userEvent.setup();
        render(<PublicBookingForm clinicId={CLINIC_ID} />);
        await user.type(
          await screen.findByPlaceholderText('山田 太郎'),
          '合成 利用者'
        );
        await user.type(
          screen.getByPlaceholderText('09012345678'),
          '09012345678'
        );
        await user.click(screen.getByRole('button', { name: /次へ/ }));
        expect(screen.getByText('掲載メニュー')).toBeInTheDocument();
        const button = screen.getByRole('button', {
          name: '予約リクエストを送信',
        });
        if (policy === 'restricted_catalog') {
          expect(
            screen.getByText('料金は予約前に店舗へご確認ください。')
          ).toBeInTheDocument();
        }
        if (canSubmit) {
          await user.click(button);
          await screen.findByText(`予約番号: ${RESERVATION_ID}`);
          const [post] = getReservationPostCalls(fetchMock);
          expect(new Headers(post[1]?.headers).get('Idempotency-Key')).toMatch(
            /^[a-f0-9]{48}$/
          );
          const body = parseReservationBody(post);
          expect(body.handoff_token).toBe('synthetic-handoff');
          expect(body.expected_price).toBe(price ?? undefined);
        } else {
          expect(button).toBeDisabled();
          expect(getReservationPostCalls(fetchMock)).toHaveLength(0);
        }
        expect(
          fetchMock.mock.calls.some(([url]) =>
            /\/api\/public\/(menus|resources|availability)\?/.test(String(url))
          )
        ).toBe(false);
      } finally {
        window.history.replaceState(null, '', originalUrl);
      }
    }
  );

  it.each([
    [5000, 1500, 6500],
    [0.1, 0.2, 0.3],
  ])(
    '指名料込みの確認額を一度だけ表示し、再送でもその料金と操作キーを使う (%s + %s = %s)',
    async (menu, fee, total) => {
      bookingFormData.atomic_pricing = true;
      bookingFormData.turnstile_site_key = 'test-site-key';
      installTurnstileMock('first-submission-token');
      menuPrice = menu;
      nominationFee = fee;
      queuedReservationResponses.push(
        jsonResponse({ success: false, error: '応答を確認できません' }, 503)
      );
      const user = userEvent.setup();
      render(<PublicBookingForm clinicId={CLINIC_ID} />);
      await moveToConfirmation(user, true);
      expect(
        screen.getByText(`${total.toLocaleString()}円`)
      ).toBeInTheDocument();
      const send = screen.getByRole('button', { name: '予約リクエストを送信' });
      await user.click(send);
      await screen.findByText('応答を確認できません');
      await user.click(send);
      await screen.findByText(`予約番号: ${RESERVATION_ID}`);
      const calls = getReservationPostCalls(fetchMock);
      expect(calls).toHaveLength(2);
      const key = new Headers(calls[0][1]?.headers).get('Idempotency-Key');
      expect(key).toMatch(/^[a-f0-9]{48}$/);
      expect(new Headers(calls[1][1]?.headers).get('Idempotency-Key')).toBe(
        key
      );
      for (const call of calls) {
        const body = reservationCreateSchema.parse(parseReservationBody(call));
        expect(body.expected_price).toBe(total);
      }
      expect(parseReservationBody(calls[0]).turnstile_token).toBe(
        'first-submission-token'
      );
      expect(parseReservationBody(calls[1])).not.toHaveProperty(
        'turnstile_token'
      );
    }
  );

  it('価格変更後は再取得した0円を確認してから新しい操作として送信する', async () => {
    bookingFormData.atomic_pricing = true;
    const user = userEvent.setup();
    queuedReservationResponses.push(
      jsonResponse({ success: false, code: 'YS008', error: '価格変更' }, 409)
    );
    render(<PublicBookingForm clinicId={CLINIC_ID} />);
    await moveToConfirmation(user);
    menuPrice = 0;
    await user.click(
      screen.getByRole('button', { name: '予約リクエストを送信' })
    );
    await screen.findByText(
      '受付条件または料金が変わりました。メニューと担当者を再確認してください。'
    );
    expect(getReservationPostCalls(fetchMock)).toHaveLength(1);
    await moveToConfirmation(user);
    expect(screen.getByText('0円')).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: '予約リクエストを送信' })
    );
    await screen.findByText(`予約番号: ${RESERVATION_ID}`);
    const calls = getReservationPostCalls(fetchMock);
    expect(calls).toHaveLength(2);
    expect(parseReservationBody(calls[0]).expected_price).toBe(5000);
    expect(parseReservationBody(calls[1]).expected_price).toBe(0);
    expect(new Headers(calls[1][1]?.headers).get('Idempotency-Key')).not.toBe(
      new Headers(calls[0][1]?.headers).get('Idempotency-Key')
    );
  });

  it.each([
    [null, 0],
    [-10, 0],
    [5000, -10],
  ])(
    '料金を確定できない場合は送信できない (メニュー %s、指名料 %s)',
    async (menu, fee) => {
      bookingFormData.atomic_pricing = true;
      menuPrice = menu;
      nominationFee = fee ?? 0;
      const user = userEvent.setup();
      render(<PublicBookingForm clinicId={CLINIC_ID} />);
      await moveToConfirmation(user, true);
      expect(screen.getByText('料金未設定')).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: '予約リクエストを送信' })
      ).toBeDisabled();
      expect(getReservationPostCalls(fetchMock)).toHaveLength(0);
    }
  );

  it('自動確定した予約では院の確認待ちと案内しない', async () => {
    const user = userEvent.setup();
    bookingFormData.atomic_pricing = true;
    queuedReservationResponses.push(
      jsonResponse(
        {
          success: true,
          data: { reservation_id: RESERVATION_ID, status: 'confirmed' },
        },
        201
      )
    );
    render(<PublicBookingForm clinicId={CLINIC_ID} />);
    await moveToConfirmation(user);
    expect(screen.queryByText(/未確定予約として/)).not.toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: '予約リクエストを送信' })
    );
    expect(await screen.findByText('予約が確定しました。')).toBeInTheDocument();
    expect(screen.getByText(`予約番号: ${RESERVATION_ID}`)).toBeInTheDocument();
  });

  it('Step 1から完了まで遷移し、指名なし予約を送信する', async () => {
    const user = userEvent.setup();

    render(<PublicBookingForm clinicId={CLINIC_ID} />);

    expect(await screen.findByText('メニューを選択')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /次へ/ }));

    expect(screen.getByText('担当者を選択')).toBeInTheDocument();
    expect(screen.getByText('指名なし')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /次へ/ }));

    expect(await screen.findByText('日時を選択')).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: '10:00' }));
    await user.click(screen.getByRole('button', { name: /次へ/ }));

    expect(screen.getByText('患者情報を入力')).toBeInTheDocument();
    await user.type(screen.getByPlaceholderText('山田 太郎'), '山田 太郎');
    await user.type(screen.getByPlaceholderText('09012345678'), '09012345678');
    await user.click(screen.getByRole('button', { name: /次へ/ }));

    expect(screen.getByRole('heading', { name: '確認' })).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: '予約リクエストを送信' })
    );

    expect(
      await screen.findByText('予約リクエストを受け付けました。')
    ).toBeInTheDocument();
    expect(screen.getByText(`予約番号: ${RESERVATION_ID}`)).toBeInTheDocument();
    expect(
      screen.getByText('院が確認するまで、予約は未確定です。')
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/public/reservations',
        expect.objectContaining({ method: 'POST' })
      );
    });

    const reservationCall = fetchMock.mock.calls.find(call => {
      const url = String(call[0]);
      const init = call[1];
      return url === '/api/public/reservations' && init?.method === 'POST';
    });

    expect(reservationCall).toBeDefined();
    const body = JSON.parse(String(reservationCall?.[1]?.body)) as {
      resource_id: string;
      start_time: string;
      line_id_token?: string;
    };
    expect(body.resource_id).toBe('any');
    expect(body.start_time).toContain('+09:00');
    expect(body.line_id_token).toBeUndefined();
  });

  it('Turnstile有効時は確認画面で取得したtokenを予約POSTに同梱する', async () => {
    bookingFormData = {
      ...defaultBookingFormData(),
      turnstile_site_key: 'turnstile-site-key',
    };
    const turnstile = installTurnstileMock('turnstile-token-001');
    const user = userEvent.setup();

    render(<PublicBookingForm clinicId={CLINIC_ID} />);

    expect(await screen.findByText('メニューを選択')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /次へ/ }));
    await user.click(screen.getByRole('button', { name: /次へ/ }));
    await user.click(await screen.findByRole('button', { name: '10:00' }));
    await user.click(screen.getByRole('button', { name: /次へ/ }));
    await user.type(screen.getByPlaceholderText('山田 太郎'), '山田 太郎');
    await user.type(screen.getByPlaceholderText('09012345678'), '09012345678');
    await user.click(screen.getByRole('button', { name: /次へ/ }));

    expect(await screen.findByText('Turnstile widget')).toBeInTheDocument();
    await waitFor(() => {
      expect(turnstile.render).toHaveBeenCalledTimes(1);
    });
    await user.click(
      screen.getByRole('button', { name: '予約リクエストを送信' })
    );

    expect(
      await screen.findByText('予約リクエストを受け付けました。')
    ).toBeInTheDocument();

    const reservationCall = fetchMock.mock.calls.find(call => {
      const url = String(call[0]);
      const init = call[1];
      return url === '/api/public/reservations' && init?.method === 'POST';
    });
    const body = JSON.parse(String(reservationCall?.[1]?.body)) as {
      turnstile_token?: string;
    };
    expect(body.turnstile_token).toBe('turnstile-token-001');
  });

  it('booking-form API 500時はフォーム本体を表示しない', async () => {
    bookingFormStatus = 500;

    render(<PublicBookingForm clinicId={CLINIC_ID} />);

    expect(
      await screen.findByRole('heading', {
        name: '予約情報を表示できません',
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText('予約フォーム設定の取得に失敗しました')
    ).toBeInTheDocument();
    expect(screen.queryByText('メニューを選択')).not.toBeInTheDocument();
  });

  it('previewModeではbookingFormOverrideを優先しbooking-form API失敗に依存しない', async () => {
    bookingFormStatus = 500;

    render(
      <PublicBookingForm
        clinicId={CLINIC_ID}
        previewMode
        bookingFormOverride={defaultBookingFormData()}
      />
    );

    expect(await screen.findByText('メニューを選択')).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some(call => {
        const url = new URL(String(call[0]), 'http://localhost');
        return url.pathname === '/api/public/booking-form';
      })
    ).toBe(false);
  });

  it('CAPTCHA_FAILED後は入力値を保持してTurnstile付きで再送できる', async () => {
    bookingFormData = {
      ...defaultBookingFormData(),
      liff_id: '2000000000-AbCdEfGh',
      turnstile_site_key: 'turnstile-site-key',
    };
    mockLiffGetIDToken.mockReturnValue('line-id-token-001');
    queuedReservationResponses = [
      jsonResponse(
        {
          success: false,
          error: 'CAPTCHA verification failed',
          code: 'CAPTCHA_FAILED',
        },
        400
      ),
    ];
    const turnstile = installTurnstileMock('turnstile-token-002');
    const user = userEvent.setup();

    render(<PublicBookingForm clinicId={CLINIC_ID} />);

    await moveToConfirmation(user);
    expect(screen.queryByText('Turnstile widget')).not.toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: '予約リクエストを送信' })
    );

    expect(
      await screen.findByText('本人確認を追加で行ってください')
    ).toBeInTheDocument();
    expect(screen.getByText('山田 太郎')).toBeInTheDocument();
    expect(await screen.findByText('Turnstile widget')).toBeInTheDocument();
    await waitFor(() => {
      expect(turnstile.render).toHaveBeenCalledTimes(1);
    });

    await user.click(
      screen.getByRole('button', { name: '予約リクエストを送信' })
    );
    expect(
      await screen.findByText('予約リクエストを受け付けました。')
    ).toBeInTheDocument();

    const reservationCalls = getReservationPostCalls(fetchMock);
    expect(reservationCalls).toHaveLength(2);
    const firstBody = parseReservationBody(reservationCalls[0]);
    const secondBody = parseReservationBody(reservationCalls[1]);
    expect(firstBody.line_id_token).toBe('line-id-token-001');
    expect(firstBody.turnstile_token).toBeUndefined();
    expect(secondBody.line_id_token).toBe('line-id-token-001');
    expect(secondBody.turnstile_token).toBe('turnstile-token-002');
  });

  it('campaign_id付き導線では予約POSTにcampaign_idを同梱する', async () => {
    const user = userEvent.setup();

    render(<PublicBookingForm clinicId={CLINIC_ID} campaignId={CAMPAIGN_ID} />);

    expect(await screen.findByText('メニューを選択')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /次へ/ }));
    await user.click(screen.getByRole('button', { name: /次へ/ }));
    await user.click(await screen.findByRole('button', { name: '10:00' }));
    await user.click(screen.getByRole('button', { name: /次へ/ }));
    await user.type(screen.getByPlaceholderText('山田 太郎'), '山田 太郎');
    await user.type(screen.getByPlaceholderText('09012345678'), '09012345678');
    await user.click(screen.getByRole('button', { name: /次へ/ }));
    await user.click(
      screen.getByRole('button', { name: '予約リクエストを送信' })
    );

    expect(
      await screen.findByText('予約リクエストを受け付けました。')
    ).toBeInTheDocument();

    const reservationCall = fetchMock.mock.calls.find(call => {
      const url = String(call[0]);
      const init = call[1];
      return url === '/api/public/reservations' && init?.method === 'POST';
    });
    const body = JSON.parse(String(reservationCall?.[1]?.body)) as {
      campaign_id?: string;
    };
    expect(body.campaign_id).toBe(CAMPAIGN_ID);
  });

  it('LIFF初期化成功時はIDトークンを同梱し、表示名を氏名初期値に使う', async () => {
    bookingFormData = {
      ...defaultBookingFormData(),
      liff_id: '2000000000-AbCdEfGh',
      oa_basic_id: '@testclinic',
    };
    mockLiffGetIDToken.mockReturnValue('line-id-token-001');
    const user = userEvent.setup();

    render(<PublicBookingForm clinicId={CLINIC_ID} />);

    expect(await screen.findByText('メニューを選択')).toBeInTheDocument();
    await waitFor(() => {
      expect(mockLiffInit).toHaveBeenCalledWith({
        liffId: '2000000000-AbCdEfGh',
      });
    });
    await user.click(screen.getByRole('button', { name: /次へ/ }));
    await user.click(screen.getByRole('button', { name: /次へ/ }));
    await user.click(await screen.findByRole('button', { name: '10:00' }));
    await user.click(screen.getByRole('button', { name: /次へ/ }));

    expect(await screen.findByDisplayValue('LINE 太郎')).toBeInTheDocument();
    await user.type(screen.getByPlaceholderText('09012345678'), '09012345678');
    await user.click(screen.getByRole('button', { name: /次へ/ }));
    await user.click(
      screen.getByRole('button', { name: '予約リクエストを送信' })
    );

    expect(
      await screen.findByText('予約リクエストを受け付けました。')
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'LINEで友だち追加' })
    ).toHaveAttribute('href', 'https://line.me/R/ti/p/%40testclinic');

    const reservationCall = fetchMock.mock.calls.find(call => {
      const url = String(call[0]);
      const init = call[1];
      return url === '/api/public/reservations' && init?.method === 'POST';
    });
    const body = JSON.parse(String(reservationCall?.[1]?.body)) as {
      customer_name: string;
      line_id_token?: string;
    };
    expect(body.customer_name).toBe('LINE 太郎');
    expect(body.line_id_token).toBe('line-id-token-001');
  });

  it('LIFF初期化失敗時もWeb予約として完了できる', async () => {
    bookingFormData = {
      ...defaultBookingFormData(),
      liff_id: '2000000000-AbCdEfGh',
    };
    mockLiffInit.mockRejectedValue(new Error('LIFF init failed'));
    const user = userEvent.setup();

    render(<PublicBookingForm clinicId={CLINIC_ID} />);

    expect(await screen.findByText('メニューを選択')).toBeInTheDocument();
    await waitFor(() => expect(mockLiffInit).toHaveBeenCalled());
    await user.click(screen.getByRole('button', { name: /次へ/ }));
    await user.click(screen.getByRole('button', { name: /次へ/ }));
    await user.click(await screen.findByRole('button', { name: '10:00' }));
    await user.click(screen.getByRole('button', { name: /次へ/ }));
    await user.type(screen.getByPlaceholderText('山田 太郎'), '山田 太郎');
    await user.type(screen.getByPlaceholderText('09012345678'), '09012345678');
    await user.click(screen.getByRole('button', { name: /次へ/ }));
    await user.click(
      screen.getByRole('button', { name: '予約リクエストを送信' })
    );

    expect(
      await screen.findByText('予約リクエストを受け付けました。')
    ).toBeInTheDocument();

    const reservationCall = fetchMock.mock.calls.find(call => {
      const url = String(call[0]);
      const init = call[1];
      return url === '/api/public/reservations' && init?.method === 'POST';
    });
    const body = JSON.parse(String(reservationCall?.[1]?.body)) as {
      line_id_token?: string;
    };
    expect(body.line_id_token).toBeUndefined();
  });

  it.each([false, true])(
    '有効なLINE空き枠では担当者と開始日時を固定してevent IDを送信する (atomic=%s)',
    async atomic => {
      bookingFormData = {
        ...defaultBookingFormData(),
        liff_id: '2000000000-AbCdEfGh',
        atomic_pricing: atomic,
      };
      if (atomic) {
        const fetchDefault = fetchMock.getMockImplementation();
        if (!fetchDefault)
          throw new Error('Missing default fetch implementation');
        fetchMock.mockImplementation((input, init) => {
          if (String(input).startsWith('/api/public/availability?')) {
            return Promise.resolve(
              jsonResponse({
                success: true,
                data: { slot_minutes: 30, days: [] },
              })
            );
          }
          return fetchDefault(input, init);
        });
      }
      mockLiffGetIDToken.mockReturnValue('line-id-token-001');
      const user = userEvent.setup();

      render(
        <PublicBookingForm
          clinicId={CLINIC_ID}
          availabilityEventId={AVAILABILITY_EVENT_ID}
        />
      );

      expect(
        await screen.findByText('LINE通知の限定空き枠')
      ).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /次へ/ }));
      expect(screen.getByText('担当者を選択')).toBeInTheDocument();
      expect(
        screen.getByText('この通知枠では担当者を変更できません。')
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: /指名なし/ })
      ).not.toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /次へ/ }));
      expect(screen.getByText('日時を選択')).toBeInTheDocument();
      expect(
        screen.getByText('この通知枠では日時を変更できません。')
      ).toBeInTheDocument();
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /次へ/ })).toBeEnabled();
      });
      await user.click(screen.getByRole('button', { name: /次へ/ }));
      await user.type(screen.getByPlaceholderText('山田 太郎'), '山田 太郎');
      await user.type(
        screen.getByPlaceholderText('09012345678'),
        '09012345678'
      );
      await user.click(screen.getByRole('button', { name: /次へ/ }));
      await user.click(
        screen.getByRole('button', { name: '予約リクエストを送信' })
      );

      expect(
        await screen.findByText('予約リクエストを受け付けました。')
      ).toBeInTheDocument();
      const reservationCall = getReservationPostCalls(fetchMock)[0];
      const body = parseReservationBody(reservationCall);
      expect(body.availability_event_id).toBe(AVAILABILITY_EVENT_ID);
      expect(body.resource_id).toBe(STAFF_ID);
      expect(body.start_time).toBe(`${AVAILABILITY_EVENT_DATE}T10:00:00+09:00`);
      expect(reservationCreateSchema.parse(body).expected_price).toBe(
        atomic ? 5000 : undefined
      );
      expect(
        new Headers(reservationCall[1]?.headers).has('Idempotency-Key')
      ).toBe(false);
      if (atomic) {
        expect(
          fetchMock.mock.calls.some(([url]) =>
            String(url).startsWith('/api/public/availability?')
          )
        ).toBe(false);
      }
    }
  );

  it('無効な通知枠は自動降格せず明示操作で通常予約へ切り替える', async () => {
    bookingFormData = {
      ...defaultBookingFormData(),
      liff_id: '2000000000-AbCdEfGh',
    };
    mockLiffGetIDToken.mockReturnValue('line-id-token-001');
    availabilityEventStatus = 409;
    const user = userEvent.setup();

    render(
      <PublicBookingForm
        clinicId={CLINIC_ID}
        availabilityEventId={AVAILABILITY_EVENT_ID}
      />
    );

    expect(
      await screen.findByText(
        'この空き枠は予約済み、取消済み、または期限切れです'
      )
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /次へ/ })).toBeDisabled();
    await user.click(
      screen.getByRole('button', { name: '通常予約に切り替える' })
    );
    expect(screen.getByRole('button', { name: /次へ/ })).toBeEnabled();
  });

  it('担当者指名時に指名料と確認画面の保存総額(6,500円)・内訳を表示する', async () => {
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input), 'http://localhost');
      if (url.pathname === '/api/public/menus') {
        return jsonResponse({
          success: true,
          data: {
            clinic_name: 'テスト整骨院',
            menus: [
              {
                id: MENU_ID,
                name: '標準施術',
                description: '肩こりや腰痛の相談',
                price: 5000,
                duration_minutes: 60,
                category: 'treatment',
                is_insurance_applicable: false,
              },
            ],
          },
        });
      }
      if (url.pathname === '/api/public/resources') {
        return jsonResponse({
          success: true,
          data: {
            clinic_name: 'テスト整骨院',
            resources: [
              {
                id: STAFF_ID,
                name: '田中先生',
                type: 'staff',
                max_concurrent: 1,
                nomination_fee: 1500,
              },
            ],
          },
        });
      }
      if (url.pathname === '/api/public/booking-form') {
        return jsonResponse({ success: true, data: bookingFormData });
      }
      if (url.pathname === '/api/public/availability') {
        const date = url.searchParams.get('date_from') ?? '2026-07-05';
        return jsonResponse({
          success: true,
          data: {
            slot_minutes: 30,
            days: [
              {
                date,
                is_closed: false,
                slots: [
                  { start: '10:00', available: true, resource_ids: [STAFF_ID] },
                ],
              },
            ],
          },
        });
      }
      if (
        url.pathname === '/api/public/reservations' &&
        init?.method === 'POST'
      ) {
        return jsonResponse(
          {
            success: true,
            data: {
              reservation_id: RESERVATION_ID,
              clinic_name: 'テスト整骨院',
              menu_name: '標準施術',
              start_time: '2026-07-05T01:00:00.000Z',
              end_time: '2026-07-05T02:00:00.000Z',
              status: 'unconfirmed',
              resource_id: STAFF_ID,
              is_staff_requested: true,
            },
          },
          201
        );
      }
      return jsonResponse({ success: false, error: 'not found' }, 404);
    });

    const user = userEvent.setup();
    render(<PublicBookingForm clinicId={CLINIC_ID} />);

    expect(await screen.findByText('メニューを選択')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /次へ/ }));

    expect(screen.getByText('担当者を選択')).toBeInTheDocument();
    expect(screen.getByText('指名料 +1,500円')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /田中先生/ }));
    await user.click(screen.getByRole('button', { name: /次へ/ }));

    await user.click(await screen.findByRole('button', { name: '10:00' }));
    await user.click(screen.getByRole('button', { name: /次へ/ }));

    await user.type(screen.getByPlaceholderText('山田 太郎'), '山田 太郎');
    await user.type(screen.getByPlaceholderText('09012345678'), '09012345678');
    await user.click(screen.getByRole('button', { name: /次へ/ }));

    expect(screen.getByRole('heading', { name: '確認' })).toBeInTheDocument();
    expect(screen.getByText('6,500円')).toBeInTheDocument();
    expect(
      screen.getByText('内訳: メニュー 5,000円 + 指名料 1,500円')
    ).toBeInTheDocument();
  });

  it('メニュー料金がnull(料金未設定)の場合は確認画面でも無料(0円)と断定せず料金未設定を表示する', async () => {
    fetchMock.mockImplementation(async input => {
      const url = new URL(String(input), 'http://localhost');
      if (url.pathname === '/api/public/menus') {
        return jsonResponse({
          success: true,
          data: {
            clinic_name: 'テスト整骨院',
            menus: [
              {
                id: MENU_ID,
                name: '相談メニュー',
                description: null,
                price: null,
                duration_minutes: 30,
                category: 'treatment',
                is_insurance_applicable: false,
              },
            ],
          },
        });
      }
      if (url.pathname === '/api/public/resources') {
        return jsonResponse({
          success: true,
          data: {
            clinic_name: 'テスト整骨院',
            resources: [
              {
                id: STAFF_ID,
                name: '田中先生',
                type: 'staff',
                max_concurrent: 1,
                nomination_fee: 1500,
              },
            ],
          },
        });
      }
      if (url.pathname === '/api/public/booking-form') {
        return jsonResponse({ success: true, data: bookingFormData });
      }
      if (url.pathname === '/api/public/availability') {
        const date = url.searchParams.get('date_from') ?? '2026-07-05';
        return jsonResponse({
          success: true,
          data: {
            slot_minutes: 30,
            days: [
              {
                date,
                is_closed: false,
                slots: [
                  { start: '10:00', available: true, resource_ids: [STAFF_ID] },
                ],
              },
            ],
          },
        });
      }
      return jsonResponse({ success: false, error: 'not found' }, 404);
    });

    const user = userEvent.setup();
    render(<PublicBookingForm clinicId={CLINIC_ID} />);

    await moveToConfirmation(user);
    expect(screen.getByText('料金未設定')).toBeInTheDocument();
    expect(screen.queryByText('0円')).not.toBeInTheDocument();
  });

  it('指名なし予約では確認画面にメニュー金額5,000円のみを表示し指名料内訳は表示しない', async () => {
    fetchMock.mockImplementation(async input => {
      const url = new URL(String(input), 'http://localhost');
      if (url.pathname === '/api/public/menus') {
        return jsonResponse({
          success: true,
          data: {
            clinic_name: 'テスト整骨院',
            menus: [
              {
                id: MENU_ID,
                name: '標準施術',
                description: null,
                price: 5000,
                duration_minutes: 60,
                category: 'treatment',
                is_insurance_applicable: false,
              },
            ],
          },
        });
      }
      if (url.pathname === '/api/public/resources') {
        return jsonResponse({
          success: true,
          data: {
            clinic_name: 'テスト整骨院',
            resources: [
              {
                id: STAFF_ID,
                name: '田中先生',
                type: 'staff',
                max_concurrent: 1,
                nomination_fee: 1500,
              },
            ],
          },
        });
      }
      if (url.pathname === '/api/public/booking-form') {
        return jsonResponse({ success: true, data: bookingFormData });
      }
      if (url.pathname === '/api/public/availability') {
        const date = url.searchParams.get('date_from') ?? '2026-07-05';
        return jsonResponse({
          success: true,
          data: {
            slot_minutes: 30,
            days: [
              {
                date,
                is_closed: false,
                slots: [
                  { start: '10:00', available: true, resource_ids: [STAFF_ID] },
                ],
              },
            ],
          },
        });
      }
      return jsonResponse({ success: false, error: 'not found' }, 404);
    });

    const user = userEvent.setup();
    render(<PublicBookingForm clinicId={CLINIC_ID} />);

    await moveToConfirmation(user);
    expect(screen.getByText('5,000円')).toBeInTheDocument();
    expect(screen.queryByText(/内訳:/)).not.toBeInTheDocument();
  });

  it('LINE空き枠通知の指名担当に指名料がある場合、Step 2と確認画面で指名料込み総額(6,500円)を表示する', async () => {
    bookingFormData = {
      ...defaultBookingFormData(),
      liff_id: '2000000000-AbCdEfGh',
    };
    mockLiffGetIDToken.mockReturnValue('line-id-token-001');
    const baseImpl = fetchMock.getMockImplementation()!;
    fetchMock.mockImplementation(async (input, init) => {
      const url = new URL(String(input), 'http://localhost');
      if (url.pathname === '/api/public/resources') {
        return jsonResponse({
          success: true,
          data: {
            clinic_name: 'テスト整骨院',
            resources: [
              {
                id: STAFF_ID,
                name: '田中先生',
                type: 'staff',
                max_concurrent: 1,
                nomination_fee: 1500,
              },
            ],
          },
        });
      }
      return baseImpl(input, init);
    });

    const user = userEvent.setup();
    render(
      <PublicBookingForm
        clinicId={CLINIC_ID}
        availabilityEventId={AVAILABILITY_EVENT_ID}
      />
    );

    expect(await screen.findByText('LINE通知の限定空き枠')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /次へ/ }));
    expect(screen.getByText('指名料 +1,500円')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /次へ/ }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /次へ/ })).toBeEnabled();
    });
    await user.click(screen.getByRole('button', { name: /次へ/ }));
    await user.type(screen.getByPlaceholderText('山田 太郎'), '山田 太郎');
    await user.type(screen.getByPlaceholderText('09012345678'), '09012345678');
    await user.click(screen.getByRole('button', { name: /次へ/ }));

    expect(screen.getByRole('heading', { name: '確認' })).toBeInTheDocument();
    expect(screen.getByText('6,500円')).toBeInTheDocument();
    expect(
      screen.getByText('内訳: メニュー 5,000円 + 指名料 1,500円')
    ).toBeInTheDocument();
  });

  it('メニュー料金が未設定(null)で指名料ありスタッフを選択した場合も料金未設定とし指名料のみを総額扱いしない', async () => {
    fetchMock.mockImplementation(async input => {
      const url = new URL(String(input), 'http://localhost');
      if (url.pathname === '/api/public/menus') {
        return jsonResponse({
          success: true,
          data: {
            clinic_name: 'テスト整骨院',
            menus: [
              {
                id: MENU_ID,
                name: '相談メニュー',
                description: null,
                price: null,
                duration_minutes: 30,
                category: 'treatment',
                is_insurance_applicable: false,
              },
            ],
          },
        });
      }
      if (url.pathname === '/api/public/resources') {
        return jsonResponse({
          success: true,
          data: {
            clinic_name: 'テスト整骨院',
            resources: [
              {
                id: STAFF_ID,
                name: '田中先生',
                type: 'staff',
                max_concurrent: 1,
                nomination_fee: 1500,
              },
            ],
          },
        });
      }
      if (url.pathname === '/api/public/booking-form') {
        return jsonResponse({ success: true, data: bookingFormData });
      }
      if (url.pathname === '/api/public/availability') {
        const date = url.searchParams.get('date_from') ?? '2026-07-05';
        return jsonResponse({
          success: true,
          data: {
            slot_minutes: 30,
            days: [
              {
                date,
                is_closed: false,
                slots: [
                  { start: '10:00', available: true, resource_ids: [STAFF_ID] },
                ],
              },
            ],
          },
        });
      }
      return jsonResponse({ success: false, error: 'not found' }, 404);
    });

    const user = userEvent.setup();
    render(<PublicBookingForm clinicId={CLINIC_ID} />);

    expect(await screen.findByText('メニューを選択')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /次へ/ }));
    await user.click(screen.getByRole('button', { name: /田中先生/ }));
    await user.click(screen.getByRole('button', { name: /次へ/ }));
    await user.click(await screen.findByRole('button', { name: '10:00' }));
    await user.click(screen.getByRole('button', { name: /次へ/ }));
    await user.type(screen.getByPlaceholderText('山田 太郎'), '山田 太郎');
    await user.type(screen.getByPlaceholderText('09012345678'), '09012345678');
    await user.click(screen.getByRole('button', { name: /次へ/ }));

    expect(screen.getByRole('heading', { name: '確認' })).toBeInTheDocument();
    expect(screen.getByText('料金未設定')).toBeInTheDocument();
    expect(
      screen.getByText('指名料 +1,500円（メニュー料金未設定）')
    ).toBeInTheDocument();
    expect(screen.queryByText(/^1,500円$/)).not.toBeInTheDocument();
    expect(screen.queryByText(/^0円$/)).not.toBeInTheDocument();
  });

  it('明示的な0円メニューでは指名なし時に0円、指名あり時に1,500円と内訳を表示する', async () => {
    fetchMock.mockImplementation(async input => {
      const url = new URL(String(input), 'http://localhost');
      if (url.pathname === '/api/public/menus') {
        return jsonResponse({
          success: true,
          data: {
            clinic_name: 'テスト整骨院',
            menus: [
              {
                id: MENU_ID,
                name: '無料カウンセリング',
                description: null,
                price: 0,
                duration_minutes: 30,
                category: 'treatment',
                is_insurance_applicable: false,
              },
            ],
          },
        });
      }
      if (url.pathname === '/api/public/resources') {
        return jsonResponse({
          success: true,
          data: {
            clinic_name: 'テスト整骨院',
            resources: [
              {
                id: STAFF_ID,
                name: '田中先生',
                type: 'staff',
                max_concurrent: 1,
                nomination_fee: 1500,
              },
            ],
          },
        });
      }
      if (url.pathname === '/api/public/booking-form') {
        return jsonResponse({ success: true, data: bookingFormData });
      }
      if (url.pathname === '/api/public/availability') {
        const date = url.searchParams.get('date_from') ?? '2026-07-05';
        return jsonResponse({
          success: true,
          data: {
            slot_minutes: 30,
            days: [
              {
                date,
                is_closed: false,
                slots: [
                  { start: '10:00', available: true, resource_ids: [STAFF_ID] },
                ],
              },
            ],
          },
        });
      }
      return jsonResponse({ success: false, error: 'not found' }, 404);
    });

    const user = userEvent.setup();
    const { unmount } = render(<PublicBookingForm clinicId={CLINIC_ID} />);

    await moveToConfirmation(user);
    expect(screen.getByText('0円')).toBeInTheDocument();
    expect(screen.queryByText(/内訳:/)).not.toBeInTheDocument();

    unmount();

    render(<PublicBookingForm clinicId={CLINIC_ID} />);
    expect(await screen.findByText('メニューを選択')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /次へ/ }));
    await user.click(screen.getByRole('button', { name: /田中先生/ }));
    await user.click(screen.getByRole('button', { name: /次へ/ }));
    await user.click(await screen.findByRole('button', { name: '10:00' }));
    await user.click(screen.getByRole('button', { name: /次へ/ }));
    await user.type(screen.getByPlaceholderText('山田 太郎'), '山田 太郎');
    await user.type(screen.getByPlaceholderText('09012345678'), '09012345678');
    await user.click(screen.getByRole('button', { name: /次へ/ }));

    expect(screen.getByRole('heading', { name: '確認' })).toBeInTheDocument();
    expect(screen.getByText('1,500円')).toBeInTheDocument();
    expect(
      screen.getByText('内訳: メニュー 0円 + 指名料 1,500円')
    ).toBeInTheDocument();
  });
});

type TurnstileRenderOptions = Parameters<
  NonNullable<Window['turnstile']>['render']
>[1];

type User = ReturnType<typeof userEvent.setup>;
type FetchCall = jest.SpiedFunction<typeof fetch>['mock']['calls'][number];

async function moveToConfirmation(
  user: User,
  requestStaff = false
): Promise<void> {
  expect(await screen.findByText('メニューを選択')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: /次へ/ }));
  if (requestStaff) {
    await user.click(screen.getByRole('button', { name: /田中先生/ }));
  }
  await user.click(screen.getByRole('button', { name: /次へ/ }));
  await user.click(await screen.findByRole('button', { name: '10:00' }));
  await user.click(screen.getByRole('button', { name: /次へ/ }));
  const nameInput = screen.getByPlaceholderText('山田 太郎');
  await user.clear(nameInput);
  await user.type(nameInput, '山田 太郎');
  const phoneInput = screen.getByPlaceholderText('09012345678');
  await user.clear(phoneInput);
  await user.type(phoneInput, '09012345678');
  await user.click(screen.getByRole('button', { name: /次へ/ }));
  expect(screen.getByRole('heading', { name: '確認' })).toBeInTheDocument();
}

function getReservationPostCalls(
  mock: jest.SpiedFunction<typeof fetch>
): FetchCall[] {
  return mock.mock.calls.filter(call => {
    const url = String(call[0]);
    const init = call[1];
    return url === '/api/public/reservations' && init?.method === 'POST';
  });
}

function parseReservationBody(call: FetchCall): Record<string, unknown> {
  return JSON.parse(String(call[1]?.body)) as Record<string, unknown>;
}

function installTurnstileMock(token: string) {
  const render = jest.fn(
    (container: HTMLElement, options: TurnstileRenderOptions) => {
      const marker = document.createElement('div');
      marker.textContent = 'Turnstile widget';
      container.appendChild(marker);
      options.callback(token);
      return 'turnstile-widget-001';
    }
  );
  const reset = jest.fn();
  const remove = jest.fn();
  Object.defineProperty(window, 'turnstile', {
    configurable: true,
    value: { render, reset, remove },
  });

  return { render, reset, remove };
}
