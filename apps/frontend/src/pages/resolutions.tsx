import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, LayoutGrid, Layers, List, Plus, Share2 } from 'lucide-react';
import {
  Container,
  EmptyState,
  PageContainer,
  PageHeader,
  Stack,
  cn,
} from '@wazn/ui';
import { PageUtilityActions } from '../components/layout/PageUtilityActions';
import { useDesktopTheme } from '../core/providers/ThemeContext';
import {
  RESOLUTION_CATEGORIES,
  type Resolution,
  type ResolutionCategory,
  type ResolutionStatus,
  type ResolutionViewMode,
} from '../features/resolutions/types';
import { CATEGORY_ACCENTS, computeYearlySummary } from '../features/resolutions/utils';
import { useResolutions } from '../features/resolutions/useResolutions';
import { YearlyJourneyOverview } from '../features/resolutions/components/YearlyJourneyOverview';
import { ResolutionCard } from '../features/resolutions/components/ResolutionCard';
import { ResolutionBulletList } from '../features/resolutions/components/ResolutionBulletList';
import { ResolutionShacksView } from '../features/resolutions/components/ResolutionShacksView';
import { StyledSelect } from '../features/resolutions/components/StyledSelect';
import { AddResolutionModal } from '../features/resolutions/components/AddResolutionModal';
import { ResolutionDetailModal } from '../features/resolutions/components/ResolutionDetailModal';
import { CelebrationOverlay } from '../features/resolutions/components/CelebrationOverlay';
import {
  LinkedInShareModal,
  type ShareMode,
} from '../features/resolutions/components/LinkedInShareModal';

export const ResolutionsPage: React.FC = () => {
  const navigate = useNavigate();
  const { theme } = useDesktopTheme();
  const isDark = theme === 'dark';

  const {
    resolutions,
    celebration,
    dismissCelebration,
    addResolution,
    logProgress,
    toggleMilestone,
    addMilestone,
    completeResolution,
    archiveResolution,
    restoreResolution,
    deleteResolution,
    updateResolutionSize,
  } = useResolutions();

  const currentYear = new Date().getFullYear();

  const availableYears = useMemo(() => {
    const years = new Set<number>([currentYear]);
    resolutions.forEach((r) => years.add(r.year));
    return Array.from(years).sort((a, b) => b - a);
  }, [resolutions, currentYear]);

  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [statusTab, setStatusTab] = useState<ResolutionStatus>('active');
  const [categoryFilter, setCategoryFilter] = useState<ResolutionCategory | 'All'>('All');
  const [viewMode, setViewMode] = useState<ResolutionViewMode>(() => {
    const saved = localStorage.getItem('wazn_resolutions_view_mode');
    return saved === 'bullets' || saved === 'shacks' ? saved : 'cards';
  });

  const handleViewModeChange = (mode: ResolutionViewMode) => {
    setViewMode(mode);
    localStorage.setItem('wazn_resolutions_view_mode', mode);
  };

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedResolutionId, setSelectedResolutionId] = useState<string | null>(null);

  const [shareState, setShareState] = useState<{
    isOpen: boolean;
    mode: ShareMode;
    resolution?: Resolution | null;
  }>({ isOpen: false, mode: 'single', resolution: null });

  const yearlySummary = useMemo(
    () => computeYearlySummary(resolutions, selectedYear),
    [resolutions, selectedYear]
  );

  const yearResolutions = useMemo(
    () => resolutions.filter((r) => r.year === selectedYear),
    [resolutions, selectedYear]
  );

  const countsByStatus = useMemo(
    () => ({
      active: yearResolutions.filter((r) => r.status === 'active').length,
      completed: yearResolutions.filter((r) => r.status === 'completed').length,
      archived: yearResolutions.filter((r) => r.status === 'archived').length,
    }),
    [yearResolutions]
  );

  const filteredResolutions = useMemo(() => {
    return yearResolutions.filter((r) => {
      if (r.status !== statusTab) return false;
      if (categoryFilter !== 'All' && r.category !== categoryFilter) return false;
      return true;
    });
  }, [yearResolutions, statusTab, categoryFilter]);

  const completedInYear = useMemo(
    () => yearResolutions.filter((r) => r.status === 'completed'),
    [yearResolutions]
  );

  const selectedResolution = useMemo(
    () => resolutions.find((r) => r.id === selectedResolutionId) ?? null,
    [resolutions, selectedResolutionId]
  );

  const handleQuickAction = (resolution: Resolution) => {
    if (resolution.trackingMethod === 'one-time') {
      completeResolution(resolution.id);
    } else {
      logProgress(resolution.id, { delta: 1 });
    }
  };

  const openShareModal = (mode: ShareMode, resolution?: Resolution) => {
    setShareState({ isOpen: true, mode, resolution: resolution ?? null });
  };

  return (
    <>
      {/* Mobile Header */}
      <header className="md:hidden sticky top-0 z-40 bg-white/90 backdrop-blur-xl border-b border-slate-200/80 pt-safe-header">
        <Container size="md" className="h-16 flex items-center justify-between px-4">
          <button
            type="button"
            onClick={() => navigate('/')}
            aria-label="Go Back"
            className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200/80 hover:bg-slate-200/70 flex items-center justify-center text-slate-700 transition-colors cursor-pointer"
          >
            <ArrowLeft size={16} />
          </button>

          <span className="font-bold text-base text-slate-900 tracking-tight">
            Goals & Resolutions
          </span>

          <div className="w-9 h-9 rounded-xl border border-slate-200/80 flex items-center justify-center overflow-hidden shrink-0">
            <img src="/wazn-logo.svg" alt="Wazn" className="w-full h-full object-contain p-1" />
          </div>
        </Container>
      </header>

      <PageContainer>
        <Stack gap={6}>
          <PageHeader
            title="Goals & Resolutions"
            subtitle="Track your goals and keep your promises."
            actions={<PageUtilityActions />}
            className="hidden md:flex"
          />

          {/* A. Yearly Journey Overview */}
          <YearlyJourneyOverview
            summary={yearlySummary}
            availableYears={availableYears}
            selectedYear={selectedYear}
            onSelectYear={(yr) => {
              setSelectedYear(yr);
              if (yr < currentYear && countsByStatus.active === 0) {
                setStatusTab('completed');
              }
            }}
            onShareYearly={() => openShareModal('yearly')}
            onAddResolution={() => setIsAddOpen(true)}
            isDark={isDark}
          />

          {/* B. Your Resolutions */}
          <section aria-label="Your resolutions" className="flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base sm:text-lg font-semibold tracking-tight text-slate-900">
                Your resolutions
              </h2>

              <div className="flex items-center gap-2">
                {completedInYear.length > 0 && statusTab === 'completed' && (
                  <button
                    type="button"
                    onClick={() => openShareModal('multiple')}
                    className="h-8 px-3 rounded-lg text-xs font-semibold border bg-white hover:bg-slate-50 border-slate-200 text-slate-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Share2 size={13} />
                    <span>Share</span>
                  </button>
                )}
              </div>
            </div>

            {/* Filter Bar: Status Tabs + View Mode + Category Select */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
              <div
                className="w-full sm:w-auto grid grid-cols-3 sm:inline-flex items-center h-9 rounded-xl p-1 border bg-white border-slate-200/80 shadow-2xs"
                role="tablist"
                aria-label="Filter by status"
              >
                {(
                  [
                    { id: 'active', label: 'Active', count: countsByStatus.active },
                    { id: 'completed', label: 'Done', count: countsByStatus.completed },
                    { id: 'archived', label: 'Archived', count: countsByStatus.archived },
                  ] as { id: ResolutionStatus; label: string; count: number }[]
                ).map((tab) => {
                  const isActive = statusTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setStatusTab(tab.id)}
                      className={cn(
                        'h-full px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500',
                        isActive
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      )}
                    >
                      <span>{tab.label}</span>
                      <span className="text-[11px] tabular-nums opacity-75">
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="w-full sm:w-auto flex items-center gap-2">
                {/* View Mode Switcher: Cards | Bullets | Shacks */}
                <div
                  className="inline-flex items-center h-9 rounded-xl p-1 border bg-white border-slate-200/80 shadow-2xs shrink-0"
                  role="group"
                  aria-label="Resolution view mode"
                >
                  {(
                    [
                      { id: 'cards', label: 'Cards', icon: LayoutGrid },
                      { id: 'bullets', label: 'Bullets', icon: List },
                      { id: 'shacks', label: 'Shacks', icon: Layers },
                    ] as const
                  ).map((v) => {
                    const Icon = v.icon;
                    const active = viewMode === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => handleViewModeChange(v.id)}
                        title={`${v.label} view`}
                        aria-label={`${v.label} view`}
                        aria-pressed={active}
                        className={cn(
                          'h-full px-2.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer',
                          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500',
                          active
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        )}
                      >
                        <Icon size={13} />
                        <span className="hidden sm:inline">{v.label}</span>
                      </button>
                    );
                  })}
                </div>

                <StyledSelect
                  ariaLabel="Filter by category"
                  value={categoryFilter}
                  onChange={(val) => setCategoryFilter(val)}
                  className="flex-1 sm:w-44 sm:flex-initial"
                  options={[
                    { value: 'All', label: 'All categories' },
                    ...RESOLUTION_CATEGORIES.map((cat) => ({
                      value: cat,
                      label: cat,
                      dotClass: CATEGORY_ACCENTS[cat].dot,
                    })),
                  ]}
                />
              </div>
            </div>

            {/* Resolutions Grid */}
            {filteredResolutions.length === 0 ? (
              <div className="rounded-2xl border p-8 bg-white border-slate-200/80 shadow-xs">
                <EmptyState
                  title={
                    statusTab === 'active'
                      ? `No active resolutions for ${selectedYear}`
                      : statusTab === 'completed'
                      ? `Nothing completed in ${selectedYear} yet`
                      : `No archived resolutions in ${selectedYear}`
                  }
                  description={
                    statusTab === 'active'
                      ? 'Start with one small promise you want to keep this year.'
                      : 'Completed and archived resolutions will show up here.'
                  }
                  action={
                    statusTab === 'active' ? (
                      <button
                        type="button"
                        onClick={() => setIsAddOpen(true)}
                        className="h-9 px-4 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Plus size={14} />
                        <span>Create your first resolution</span>
                      </button>
                    ) : undefined
                  }
                />
              </div>
            ) : viewMode === 'bullets' ? (
              <ResolutionBulletList
                resolutions={filteredResolutions}
                onOpenDetails={(r) => setSelectedResolutionId(r.id)}
                onToggleComplete={(r) =>
                  r.status === 'completed'
                    ? restoreResolution(r.id)
                    : completeResolution(r.id)
                }
              />
            ) : viewMode === 'shacks' ? (
              <ResolutionShacksView
                resolutions={filteredResolutions}
                onOpenDetails={(r) => setSelectedResolutionId(r.id)}
                onResize={updateResolutionSize}
              />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                {filteredResolutions.map((res) => (
                  <ResolutionCard
                    key={res.id}
                    resolution={res}
                    onOpenDetails={(r) => setSelectedResolutionId(r.id)}
                    onQuickAction={handleQuickAction}
                    isDark={isDark}
                  />
                ))}
              </div>
            )}
          </section>
        </Stack>
      </PageContainer>

      {/* Add Resolution Modal */}
      <AddResolutionModal
        isOpen={isAddOpen}
        defaultYear={selectedYear}
        onClose={() => setIsAddOpen(false)}
        onCreate={(input) => {
          addResolution(input);
          if (input.year) setSelectedYear(input.year);
          setStatusTab('active');
        }}
        isDark={isDark}
      />

      {/* Resolution Details Modal */}
      <ResolutionDetailModal
        resolution={selectedResolution}
        onClose={() => setSelectedResolutionId(null)}
        onLogProgress={logProgress}
        onToggleMilestone={toggleMilestone}
        onAddMilestone={addMilestone}
        onComplete={completeResolution}
        onArchive={archiveResolution}
        onRestore={restoreResolution}
        onDelete={deleteResolution}
        onShare={(r) => {
          setSelectedResolutionId(null);
          openShareModal('single', r);
        }}
        isDark={isDark}
      />

      {/* Milestone & Completion Celebration */}
      <CelebrationOverlay
        event={celebration}
        onDismiss={dismissCelebration}
        onShareResolution={(r) => openShareModal('single', r)}
        isDark={isDark}
      />

      {/* LinkedIn Share Modal */}
      <LinkedInShareModal
        isOpen={shareState.isOpen}
        onClose={() => setShareState((prev) => ({ ...prev, isOpen: false }))}
        completedResolutions={completedInYear}
        initialResolution={shareState.resolution}
        initialMode={shareState.mode}
        yearlySummary={yearlySummary}
        isDark={isDark}
      />
    </>
  );
};

export default ResolutionsPage;
