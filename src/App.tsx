import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ApiErrorBanner } from './components/ApiErrorBanner';
import { ArchitectureBanner } from './components/ArchitectureBanner';
import { ConfettiOverlay } from './components/ConfettiOverlay';
import { CongratsModal } from './components/CongratsModal';
import { FiltersBar } from './components/FiltersBar';
import { Header } from './components/Header';
import { LeaderboardTable } from './components/LeaderboardTable';
import { LogRunModal } from './components/LogRunModal';
import { MembersModal } from './components/MembersModal';
import { PenaltyRuleStrip } from './components/PenaltyRuleStrip';
import { RulesModal } from './components/RulesModal';
import { StatusBar } from './components/StatusBar';
import { SummaryCards } from './components/SummaryCards';
import { SyncModal } from './components/SyncModal';
import { ToastContainer } from './components/ToastContainer';
import {
  buildDefaultWeeks,
  createDefaultMockMembers,
  loadInitialState,
  persistState,
} from './data/mockData';
import type {
  Activity,
  AppState,
  Member,
  PenaltyRules,
  RunnerRow,
  SyncTab,
  TierFilter,
  ToastItem,
  ToastType,
} from './types';
import {
  buildWeeklyReportText,
  evaluatePenalty,
  exportWeeklyCsv,
  formatShortVnd,
  getPaidKey,
} from './utils/penalty';

export default function App() {
  const weeks = useMemo(() => buildDefaultWeeks(), []);
  const defaultMockMembers = useMemo(() => createDefaultMockMembers(weeks), [weeks]);

  const [appState, setAppState] = useState<AppState>(() => loadInitialState(weeks));
  const [selectedWeek, setSelectedWeek] = useState<string>(() => weeks[0]?.id ?? '');
  const [searchQuery, setSearchQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [isSyncing, setIsSyncing] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [cloudActive, setCloudActive] = useState(false);
  const [stravaConfigured, setStravaConfigured] = useState(false);
  const [callbackDomain, setCallbackDomain] = useState<string | null>(null);
  const cloudHydratedRef = useRef(false);
  const skipNextCloudSaveRef = useRef(false);
  const saveTimerRef = useRef<number | null>(null);

  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [syncTab, setSyncTab] = useState<SyncTab>('api');
  const [rulesModalOpen, setRulesModalOpen] = useState(false);
  const [membersModalOpen, setMembersModalOpen] = useState(false);
  const [logRunModalOpen, setLogRunModalOpen] = useState(false);
  const [logRunMemberId, setLogRunMemberId] = useState<string | null>(null);

  const [congratsRunnerId, setCongratsRunnerId] = useState<string | null>(null);
  const [confettiKey, setConfettiKey] = useState(0);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastIdRef = useRef(0);

  // Load shared cloud state from Vercel Serverless API on startup
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/state', { method: 'GET' });
        if (!res.ok) return;
        const ct = res.headers.get('content-type') || '';
        if (!ct.includes('application/json')) return;
        const data = await res.json();
        if (cancelled || !Array.isArray(data?.members)) return;

        const isCloud = data.storageMode === 'cloud';
        setCloudActive(isCloud);
        setStravaConfigured(Boolean(data.stravaConfigured));
        setCallbackDomain(typeof data.callbackDomain === 'string' ? data.callbackDomain : null);

        if (isCloud) {
          skipNextCloudSaveRef.current = true;
          cloudHydratedRef.current = true;
          setAppState((prev) => ({
            ...prev,
            members: data.members as Member[],
            rules: data.rules ?? prev.rules,
            paidMap: data.paidMap && typeof data.paidMap === 'object' ? data.paidMap : prev.paidMap,
            excludeManual:
              typeof data.excludeManual === 'boolean' ? data.excludeManual : prev.excludeManual,
            oauthInviteUrl:
              prev.oauthInviteUrl ||
              (typeof data.oauthConnectUrl === 'string'
                ? data.oauthConnectUrl
                : '/api/strava/connect'),
            dataSource: 'cloud',
            lastUpdated: typeof data.lastUpdated === 'string' ? data.lastUpdated : prev.lastUpdated,
          }));
        }
      } catch {
        // Offline / local Vite dev without API — keep using localStorage cleanly
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist to localStorage & debounced Vercel Blob Cloud whenever appState changes
  useEffect(() => {
    persistState(appState);

    if (!cloudActive || !cloudHydratedRef.current || appState.dataSource !== 'cloud') {
      return;
    }
    if (skipNextCloudSaveRef.current) {
      skipNextCloudSaveRef.current = false;
      return;
    }

    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = window.setTimeout(() => {
      fetch('/api/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rules: appState.rules,
          excludeManual: appState.excludeManual,
          paidMap: appState.paidMap,
          members: appState.members,
        }),
      }).catch(() => {
        // Silent retry on next mutation or manual sync
      });
    }, 350);

    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [appState, cloudActive]);

  // Close modals on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSyncModalOpen(false);
        setRulesModalOpen(false);
        setMembersModalOpen(false);
        setLogRunModalOpen(false);
        setCongratsRunnerId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = ++toastIdRef.current;
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const triggerConfetti = useCallback(() => {
    setConfettiKey((k) => k + 1);
  }, []);

  const selectedWeekLabel = useMemo(
    () => weeks.find((w) => w.id === selectedWeek)?.label ?? selectedWeek,
    [weeks, selectedWeek]
  );

  const openSyncModal = useCallback((tab: SyncTab = 'api') => {
    setSyncTab(tab);
    setSyncModalOpen(true);
  }, []);

  const handleOpenLogRun = useCallback((memberId: string | null = null) => {
    setLogRunMemberId(memberId);
    setLogRunModalOpen(true);
  }, []);

  const handleOauthMissing = useCallback(() => {
    openSyncModal('guide');
    showToast('Hãy cấu hình "Link mời kết nối Strava OAuth" hoặc xem hướng dẫn ở tab 3.', 'info');
  }, [openSyncModal, showToast]);

  const performSync = useCallback(
    async (targetBackendUrl: string) => {
      setIsSyncing(true);
      try {
        if (!targetBackendUrl && cloudActive) {
          const res = await fetch('/api/strava/sync', { method: 'POST' });
          if (!res.ok) {
            throw new Error(`HTTP ${res.status} - Không thể đồng bộ với TADA Cloud.`);
          }
          const data = await res.json();
          if (!Array.isArray(data?.members)) {
            throw new Error('Phản hồi từ /api/strava/sync không hợp lệ.');
          }
          skipNextCloudSaveRef.current = true;
          setApiError(null);
          setStravaConfigured(Boolean(data.stravaConfigured));
          setCallbackDomain(typeof data.callbackDomain === 'string' ? data.callbackDomain : null);
          setAppState((prev) => ({
            ...prev,
            members: data.members as Member[],
            rules: data.rules ?? prev.rules,
            paidMap: data.paidMap && typeof data.paidMap === 'object' ? data.paidMap : prev.paidMap,
            excludeManual:
              typeof data.excludeManual === 'boolean' ? data.excludeManual : prev.excludeManual,
            oauthInviteUrl:
              prev.oauthInviteUrl ||
              (typeof data.oauthConnectUrl === 'string'
                ? data.oauthConnectUrl
                : '/api/strava/connect'),
            dataSource: 'cloud',
            lastUpdated: new Date().toISOString(),
          }));
          if (!data.stravaConfigured) {
            showToast(
              'Đã làm mới dữ liệu TADA Cloud (chưa gắn STRAVA_CLIENT_ID / STRAVA_CLIENT_SECRET).',
              'info'
            );
          } else {
            const sr = data.syncResult;
            const errCount = Array.isArray(sr?.errors) ? sr.errors.length : 0;
            showToast(
              `Đã đồng bộ Strava cho ${sr?.syncedMembers ?? 0} thành viên (${sr?.activitiesFetched ?? 0} hoạt động)${errCount > 0 ? ` — ${errCount} lỗi` : ''}!`,
              errCount > 0 ? 'warning' : 'success'
            );
          }
          return;
        }

        if (!targetBackendUrl) {
          await new Promise((resolve) => window.setTimeout(resolve, 400));
          setApiError(null);
          setAppState((prev) => ({
            ...prev,
            lastUpdated: new Date().toISOString(),
          }));
          showToast('Đã làm mới dữ liệu cục bộ.', 'info');
          return;
        }

        const res = await fetch(targetBackendUrl, { method: 'GET' });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status} - Không thể lấy dữ liệu từ Backend.`);
        }
        const data = await res.json();
        const membersList = Array.isArray(data) ? data : data?.members;

        if (!Array.isArray(membersList)) {
          throw new Error(
            'Định dạng JSON trả về không hợp lệ (cần mảng thành viên hoặc khóa "members").'
          );
        }

        setApiError(null);
        setAppState((prev) => ({
          ...prev,
          members: membersList as Member[],
          dataSource: 'api',
          lastUpdated: new Date().toISOString(),
        }));
        showToast('Đồng bộ dữ liệu từ Backend thành công!', 'success');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Lỗi kết nối không xác định.';
        setApiError(msg);
        showToast(`Lỗi đồng bộ: ${msg}`, 'error');
      } finally {
        setIsSyncing(false);
      }
    },
    [showToast, cloudActive]
  );

  const handleSyncNow = useCallback(() => {
    void performSync(appState.backendUrl);
  }, [performSync, appState.backendUrl]);

  const handleSaveBackendConfig = useCallback(
    (backendUrl: string, oauthInviteUrl: string) => {
      setAppState((prev) => ({
        ...prev,
        backendUrl,
        oauthInviteUrl,
      }));
      setSyncModalOpen(false);
      void performSync(backendUrl);
    },
    [performSync]
  );

  const handleResetToMock = useCallback(() => {
    setApiError(null);
    setAppState((prev) => ({
      ...prev,
      backendUrl: '',
      dataSource: cloudActive ? 'cloud' : 'mock',
      members: [],
      paidMap: {},
      lastUpdated: new Date().toISOString(),
    }));
    setSyncModalOpen(false);
    showToast('Đã xóa toàn bộ dữ liệu thành viên và lịch sử chạy.', 'info');
  }, [cloudActive, showToast]);

  const handleImportJson = useCallback(
    (membersList: Member[]) => {
      setApiError(null);
      setAppState((prev) => ({
        ...prev,
        members: membersList,
        dataSource: 'json',
        lastUpdated: new Date().toISOString(),
      }));
      showToast(`Đã nạp thành công ${membersList.length} thành viên từ JSON!`, 'success');
    },
    [showToast]
  );

  const handleSaveRules = useCallback(
    (rules: PenaltyRules) => {
      setAppState((prev) => ({ ...prev, rules }));
      showToast(
        `Đã cập nhật luật: <${rules.lowThresholdKm}km (${formatShortVnd(rules.lowFineVnd)}) | ${rules.lowThresholdKm}–<${rules.goalKm}km (${formatShortVnd(rules.midFineVnd)}) | ≥${rules.goalKm}km Chúc mừng!`,
        'success'
      );
    },
    [showToast]
  );

  const handleAddMember = useCallback(
    (name: string) => {
      const newMember: Member = {
        id: 'm_' + Date.now(),
        name,
        oauthConnected: false,
        activities: [],
      };
      setAppState((prev) => ({ ...prev, members: [...prev.members, newMember] }));
      showToast(`Đã thêm thành viên "${name}".`, 'success');
    },
    [showToast]
  );

  const handleToggleOauth = useCallback((id: string) => {
    setAppState((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.id === id ? { ...m, oauthConnected: !m.oauthConnected } : m
      ),
    }));
  }, []);

  const handleRemoveMember = useCallback(
    (id: string) => {
      setAppState((prev) => ({
        ...prev,
        members: prev.members.filter((m) => m.id !== id),
      }));
      showToast('Đã xóa thành viên khỏi danh sách.', 'info');
    },
    [showToast]
  );

  const handleTogglePaid = useCallback(
    (memberId: string) => {
      const key = getPaidKey(selectedWeek, memberId);
      setAppState((prev) => {
        const nextPaid = !prev.paidMap[key];
        const memberName = prev.members.find((m) => m.id === memberId)?.name ?? 'thành viên';
        showToast(
          nextPaid
            ? `Đã đánh dấu "${memberName}" đã nộp phạt!`
            : `Đã chuyển "${memberName}" về trạng thái Chưa nộp.`,
          nextPaid ? 'success' : 'info'
        );
        return {
          ...prev,
          paidMap: { ...prev.paidMap, [key]: nextPaid },
        };
      });
    },
    [selectedWeek, showToast]
  );

  const handleLogRun = useCallback(
    (memberId: string, activity: Activity) => {
      const member = appState.members.find((m) => m.id === memberId);
      if (!member) return;

      const calcValidKm = (acts: Activity[]) =>
        Number(
          (
            acts
              .filter(
                (a) =>
                  a.week === activity.week &&
                  (a.sport_type === 'Run' || a.sport_type === 'TrailRun') &&
                  (appState.excludeManual ? !a.manual : true)
              )
              .reduce((s, a) => s + (Number(a.distance) || 0), 0) / 1000
          ).toFixed(2)
        );

      const beforeKm = calcValidKm(member.activities || []);
      const afterKm = calcValidKm([...(member.activities || []), activity]);
      const crossedCongrats =
        beforeKm < appState.rules.goalKm && afterKm >= appState.rules.goalKm;

      setAppState((prev) => ({
        ...prev,
        lastUpdated: new Date().toISOString(),
        members: prev.members.map((m) =>
          m.id === memberId ? { ...m, activities: [...(m.activities || []), activity] } : m
        ),
      }));

      setSelectedWeek(activity.week);
      const kmAdded = (activity.distance / 1000).toFixed(2);

      if (crossedCongrats) {
        triggerConfetti();
        setCongratsRunnerId(memberId);
        showToast(
          `🎉 Chúc mừng ${member.name} vừa cán mốc ${afterKm.toFixed(2)} km tuần này!`,
          'success'
        );
      } else {
        showToast(`Đã ghi nhận +${kmAdded} km (${activity.sport_type}) cho ${member.name}.`, 'success');
      }
    },
    [appState.members, appState.excludeManual, appState.rules.goalKm, showToast, triggerConfetti]
  );

  const handleDeleteActivity = useCallback(
    (memberId: string, activityWeekIndex: number, activityWeek: string) => {
      setAppState((prev) => ({
        ...prev,
        lastUpdated: new Date().toISOString(),
        members: prev.members.map((m) => {
          if (m.id !== memberId) return m;
          let seen = -1;
          const nextActs = m.activities.filter((act) => {
            if (act.week === activityWeek) {
              seen += 1;
              return seen !== activityWeekIndex;
            }
            return true;
          });
          return { ...m, activities: nextActs };
        }),
      }));
      showToast('Đã xóa buổi chạy.', 'info');
    },
    [showToast]
  );

  const {
    rankedRows,
    filteredRows,
    totalGroupKm,
    totalGroupRuns,
    congratsCount,
    midFineCount,
    highFineCount,
    unpaidCount,
    totalFineVnd,
    collectedFineVnd,
    unpaidFineVnd,
    leader,
  } = useMemo(() => {
    const { rules, excludeManual, members, paidMap } = appState;
    const goalKm = Number(rules.goalKm) || 15;

    const computed = members.map((member) => {
      const weekActivities = (member.activities || []).filter(
        (act) => act.week === selectedWeek
      );
      const validActivities = weekActivities.filter((act) => {
        const isRunType = act.sport_type === 'Run' || act.sport_type === 'TrailRun';
        const isAllowedManual = excludeManual ? !act.manual : true;
        return isRunType && isAllowedManual;
      });

      const totalMeters = validActivities.reduce(
        (sum, a) => sum + (Number(a.distance) || 0),
        0
      );
      const totalKm = Number((totalMeters / 1000).toFixed(2));
      const progressPct = Math.min(100, Math.round((totalKm / goalKm) * 100));
      const penalty = evaluatePenalty(totalKm, rules);
      const isPaid = penalty.fineVnd > 0 && Boolean(paidMap[getPaidKey(selectedWeek, member.id)]);

      return {
        id: member.id,
        name: member.name,
        oauthConnected: Boolean(member.oauthConnected),
        totalKm,
        runCount: validActivities.length,
        progressPct,
        achieved: totalKm >= goalKm,
        penalty,
        isPaid,
        weekActivities,
      };
    });

    computed.sort((a, b) => b.totalKm - a.totalKm || b.runCount - a.runCount);

    const withRanks: RunnerRow[] = computed.map((r, idx) => ({ ...r, rank: idx + 1 }));

    const q = searchQuery.trim().toLowerCase();
    const filtered = withRanks.filter((r) => {
      const matchName = !q || r.name.toLowerCase().includes(q);
      const matchTier =
        tierFilter === 'all'
          ? true
          : tierFilter === 'unpaid'
            ? r.penalty.fineVnd > 0 && !r.isPaid
            : r.penalty.tier === tierFilter;
      return matchName && matchTier;
    });

    const totalFine = withRanks.reduce((s, r) => s + r.penalty.fineVnd, 0);
    const collectedFine = withRanks.reduce(
      (s, r) => s + (r.isPaid ? r.penalty.fineVnd : 0),
      0
    );

    return {
      rankedRows: withRanks,
      filteredRows: filtered,
      totalGroupKm: withRanks.reduce((s, r) => s + r.totalKm, 0),
      totalGroupRuns: withRanks.reduce((s, r) => s + r.runCount, 0),
      congratsCount: withRanks.filter((r) => r.penalty.tier === 'congrats').length,
      midFineCount: withRanks.filter((r) => r.penalty.tier === 'fine_mid').length,
      highFineCount: withRanks.filter((r) => r.penalty.tier === 'fine_high').length,
      unpaidCount: withRanks.filter((r) => r.penalty.fineVnd > 0 && !r.isPaid).length,
      totalFineVnd: totalFine,
      collectedFineVnd: collectedFine,
      unpaidFineVnd: Math.max(0, totalFine - collectedFine),
      leader: withRanks.length > 0 && withRanks[0].totalKm > 0 ? withRanks[0] : null,
    };
  }, [appState, selectedWeek, searchQuery, tierFilter]);

  const congratsRunner = useMemo(
    () => (congratsRunnerId ? rankedRows.find((r) => r.id === congratsRunnerId) ?? null : null),
    [congratsRunnerId, rankedRows]
  );

  const handleCelebrate = useCallback(
    (runner: RunnerRow) => {
      triggerConfetti();
      setCongratsRunnerId(runner.id);
    },
    [triggerConfetti]
  );

  const handleCopyReport = useCallback(() => {
    const report = buildWeeklyReportText(rankedRows, selectedWeekLabel, appState.rules);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(report)
        .then(() => showToast('Đã sao chép báo cáo tuần — sẵn sàng dán vào Zalo/Messenger!', 'success'))
        .catch(() => showToast('Không thể sao chép tự động vào clipboard.', 'warning'));
    } else {
      showToast('Trình duyệt không hỗ trợ sao chép tự động.', 'warning');
    }
  }, [rankedRows, selectedWeekLabel, appState.rules, showToast]);

  const handleExportCsv = useCallback(() => {
    exportWeeklyCsv(rankedRows, selectedWeek, selectedWeekLabel);
    showToast(`Đã xuất file CSV tuần ${selectedWeek}!`, 'success');
  }, [rankedRows, selectedWeek, selectedWeekLabel, showToast]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
      <ConfettiOverlay triggerKey={confettiKey} />
      <ToastContainer toasts={toasts} />

      <Header
        isSyncing={isSyncing}
        oauthInviteUrl={appState.oauthInviteUrl}
        onSyncNow={handleSyncNow}
        onOpenSyncModal={() => openSyncModal('api')}
        onOpenLogRun={() => handleOpenLogRun(null)}
        onOauthMissing={handleOauthMissing}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        <ApiErrorBanner
          message={apiError}
          onRetry={handleSyncNow}
          onCheckUrl={() => openSyncModal('api')}
          onDismiss={() => setApiError(null)}
        />

        <StatusBar
          dataSource={appState.dataSource}
          lastUpdated={appState.lastUpdated}
          excludeManual={appState.excludeManual}
          rules={appState.rules}
          onToggleExcludeManual={(checked) =>
            setAppState((prev) => ({ ...prev, excludeManual: checked }))
          }
          onOpenRulesModal={() => setRulesModalOpen(true)}
          onOpenMembersModal={() => setMembersModalOpen(true)}
        />

        <PenaltyRuleStrip
          rules={appState.rules}
          highFineCount={highFineCount}
          midFineCount={midFineCount}
          congratsCount={congratsCount}
          activeFilter={tierFilter}
          onSelectFilter={setTierFilter}
          onEditRules={() => setRulesModalOpen(true)}
        />

        <SummaryCards
          totalGroupKm={totalGroupKm}
          totalGroupRuns={totalGroupRuns}
          achievedCount={congratsCount}
          totalMembers={rankedRows.length}
          goalKm={appState.rules.goalKm}
          totalFineVnd={totalFineVnd}
          collectedFineVnd={collectedFineVnd}
          unpaidFineVnd={unpaidFineVnd}
          leader={leader}
          onEditRules={() => setRulesModalOpen(true)}
        />

        <FiltersBar
          weeks={weeks}
          selectedWeek={selectedWeek}
          searchQuery={searchQuery}
          tierFilter={tierFilter}
          counts={{
            all: rankedRows.length,
            congrats: congratsCount,
            fineMid: midFineCount,
            fineHigh: highFineCount,
            unpaid: unpaidCount,
          }}
          onWeekChange={setSelectedWeek}
          onSearchChange={setSearchQuery}
          onTierFilterChange={setTierFilter}
          onCopyReport={handleCopyReport}
          onExportCsv={handleExportCsv}
        />

        <LeaderboardTable
          rows={filteredRows}
          totalMembers={rankedRows.length}
          rules={appState.rules}
          excludeManual={appState.excludeManual}
          onTogglePaid={handleTogglePaid}
          onCelebrate={handleCelebrate}
          onQuickAddRun={(memberId) => handleOpenLogRun(memberId)}
          onDeleteActivity={handleDeleteActivity}
          onOpenMembers={() => setMembersModalOpen(true)}
        />

        <ArchitectureBanner
          cloudActive={cloudActive}
          stravaConfigured={stravaConfigured}
          callbackDomain={callbackDomain}
          onOpenGuide={() => openSyncModal('guide')}
        />
      </main>

      <footer className="py-5 text-center text-xs text-slate-600">
        TADA Run Club &bull; Theo dõi km chạy bộ &amp; quỹ phạt tuần &bull; Múi giờ
        Asia/Ho_Chi_Minh
      </footer>

      <LogRunModal
        open={logRunModalOpen}
        members={appState.members}
        weeks={weeks}
        selectedWeek={selectedWeek}
        initialMemberId={logRunMemberId}
        rules={appState.rules}
        excludeManual={appState.excludeManual}
        onClose={() => setLogRunModalOpen(false)}
        onLogRun={handleLogRun}
        onToast={showToast}
      />

      <CongratsModal
        runner={congratsRunner}
        weekLabel={selectedWeekLabel}
        goalKm={appState.rules.goalKm}
        onClose={() => setCongratsRunnerId(null)}
        onToast={showToast}
      />

      <RulesModal
        open={rulesModalOpen}
        rules={appState.rules}
        onClose={() => setRulesModalOpen(false)}
        onSave={handleSaveRules}
        onToast={showToast}
      />

      <MembersModal
        open={membersModalOpen}
        members={appState.members}
        onClose={() => setMembersModalOpen(false)}
        onAddMember={handleAddMember}
        onToggleOauth={handleToggleOauth}
        onRemoveMember={handleRemoveMember}
        onToast={showToast}
      />

      <SyncModal
        open={syncModalOpen}
        activeTab={syncTab}
        backendUrl={appState.backendUrl}
        oauthInviteUrl={appState.oauthInviteUrl}
        sampleMembers={defaultMockMembers}
        currentMembers={appState.members}
        onTabChange={setSyncTab}
        onClose={() => setSyncModalOpen(false)}
        onSaveBackendConfig={handleSaveBackendConfig}
        onResetToMock={handleResetToMock}
        onImportJson={handleImportJson}
        onToast={showToast}
      />
    </div>
  );
}
