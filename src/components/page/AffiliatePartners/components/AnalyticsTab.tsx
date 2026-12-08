'use client'

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAffiliateAnalytics, useAffiliatePartners, useInfiniteAffiliateConversions, useEnqueueConversionAudits, useAffiliateFeedJobCounts, usePartnerFeeds } from '@/services/hooks/useAffiliates'
import dynamic from 'next/dynamic'
import { TrendingUp, Users, MousePointerClick, Trophy, DollarSign, CheckCircle, BarChart2, Briefcase, HelpCircle, Download, ShieldCheck } from 'lucide-react'
import DatePicker from '@/components/form/date-picker'
import type { AffiliateAnalytics, AffiliateConversionRow, AffiliateFeedJobCounts } from '@/services/api/affiliates'
import ConversionAuditDrawer, { AuditBadge, AUDIT_FILTERS } from './ConversionAuditDrawer'
import { useAffiliatePermissions } from '@/hooks/useAffiliatePermissions'
import { formatFeedRuleCities } from '../utils/formatFeedRuleCities'

type ViewMode = 'selling' | 'buying'

const isValidViewMode = (value: string | null): value is ViewMode =>
  value === 'selling' || value === 'buying'

type AuditResultFilter = (typeof AUDIT_FILTERS)[number]['id']

type AnalyticsFilterPatch = {
  affiliate?: string
  feed?: string
  start?: string
  end?: string
  dedupe?: boolean
  requireApp?: boolean
  excludeFlagged?: boolean
  audit?: AuditResultFilter
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

function isIsoDate(value: string | null): value is string {
  return !!value && ISO_DATE.test(value)
}

function parseAuditResult(value: string | null): AuditResultFilter {
  const match = AUDIT_FILTERS.find((filter) => filter.id === value)
  return match?.id ?? ''
}

function defaultAnalyticsDate(offsetDays: number): string {
  return new Date(Date.now() - offsetDays * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
}

function escapeCsvField(value: string | number): string {
  const str = String(value)
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

function slugifyForFilename(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'all-partners'
}

function formatFeedRuleStates(states: string[]): string {
  return states.length === 0 ? 'All' : states.join(', ')
}

function downloadBuyingAnalyticsCsv({
  partnerName,
  startDate,
  endDate,
  analytics,
  feedJobCounts,
}: {
  partnerName: string
  startDate: string
  endDate: string
  analytics: AffiliateAnalytics
  feedJobCounts?: AffiliateFeedJobCounts
}) {
  const headers = [
    'Partner name',
    'Date Range',
    'Total Clicks',
    'Total Conversions',
    'Total Estimated Spend',
    'Total CPC Spend',
    'Total CPA Spend',
  ]
  const row = [
    partnerName,
    `${startDate} to ${endDate}`,
    analytics.totalClicks ?? 0,
    analytics.totalConversions ?? 0,
    (analytics.estimatedSpend ?? 0).toFixed(2),
    (analytics.cpcSpend ?? 0).toFixed(2),
    (analytics.totalCpaSpend ?? 0).toFixed(2),
  ]
  const lines = [headers.map(escapeCsvField).join(','), row.map(escapeCsvField).join(',')]

  if (feedJobCounts?.partners?.length) {
    lines.push('')
    lines.push(
      [
        'Partner name',
        'Job Target',
        'Occupation',
        'Keyword',
        'Specialty',
        'Work Setting',
        'States',
        'Cities',
        'Matching Jobs',
        'Unique Jobs',
      ]
        .map(escapeCsvField)
        .join(',')
    )
    for (const partner of feedJobCounts.partners) {
      if (partner.targets.length === 0) {
        lines.push(
          [
            partner.partnerName,
            '',
            '',
            '',
            '',
            '',
            '',
            '',
            0,
            partner.uniqueJobCount,
          ]
            .map(escapeCsvField)
            .join(',')
        )
        continue
      }
      for (const target of partner.targets) {
        lines.push(
          [
            partner.partnerName,
            target.ruleGroupLabel || '',
            target.occupationName || '',
            target.keyword || '',
            target.specialtyName || '',
            target.workSetting || '',
            formatFeedRuleStates(target.states),
            formatFeedRuleCities(target.cities, target.cityRadiusMiles),
            target.jobCount,
            '',
          ]
            .map(escapeCsvField)
            .join(',')
        )
      }
      lines.push(
        [
          partner.partnerName,
          'Unique jobs (deduplicated)',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          partner.uniqueJobCount,
        ]
          .map(escapeCsvField)
          .join(',')
      )
    }
  }

  const csv = lines.join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `affiliate-buying-report-${slugifyForFilename(partnerName)}-${startDate}-${endDate}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

// Dynamically import ApexCharts to avoid SSR issues
const Chart = dynamic(() => import('react-apexcharts'), { ssr: false })

function ToggleWithTooltip({
  label,
  checked,
  onChange,
  tooltip,
}: {
  label: string
  checked: boolean
  onChange: (value: boolean) => void
  tooltip: string
}) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className="flex items-center gap-2 cursor-pointer group/toggle"
      >
        <div
          className={`relative w-10 h-5 rounded-full transition-colors duration-200 ${checked ? 'bg-primary' : 'bg-gray-300 dark:bg-gray-600'
            }`}
        >
          <span
            className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${checked ? 'translate-x-5' : 'translate-x-0'
              }`}
          />
        </div>
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300 select-none">
          {label}
        </span>
      </button>
      <div className="relative group/tip">
        <HelpCircle className="w-4 h-4 text-gray-400 dark:text-gray-500 cursor-help" />
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover/tip:block w-72 p-3 bg-gray-900 dark:bg-gray-800 text-white text-xs rounded-lg shadow-xl z-20 leading-relaxed pointer-events-none">
          {tooltip}
          <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900 dark:border-t-gray-800" />
        </div>
      </div>
    </div>
  )
}

export default function AnalyticsTab() {
  const { canCreate } = useAffiliatePermissions()
  const router = useRouter()
  const searchParams = useSearchParams()
  const viewFromUrl = searchParams.get('view')
  const [viewMode, setViewMode] = useState<ViewMode>(() =>
    isValidViewMode(viewFromUrl) ? viewFromUrl : 'selling'
  )
  const selectedPartnerId = searchParams.get('affiliate') ?? ''
  const selectedFeedId = searchParams.get('feed') ?? ''
  const startFromUrl = searchParams.get('start')
  const endFromUrl = searchParams.get('end')
  const dateRange = {
    startDate: isIsoDate(startFromUrl) ? startFromUrl : defaultAnalyticsDate(30),
    endDate: isIsoDate(endFromUrl) ? endFromUrl : defaultAnalyticsDate(0),
  }
  const deduplicate = searchParams.get('dedupe') !== '0'
  const requireApplication = searchParams.get('requireApp') !== '0'
  const excludeFlaggedConversions = searchParams.get('excludeFlagged') !== '0'
  const auditResult = parseAuditResult(searchParams.get('audit'))
  const [auditConversion, setAuditConversion] = useState<AffiliateConversionRow | null>(null)
  const isBuyingView = viewMode === 'buying'
  const enqueueAudits = useEnqueueConversionAudits()

  const { data: partnersData } = useAffiliatePartners({ limit: 100 })
  // Load feeds for the selected partner (buying view only, so admin can filter by feed)
  const { data: partnerFeeds } = usePartnerFeeds(isBuyingView && selectedPartnerId ? selectedPartnerId : '')

  const analyticsFilters = {
    affiliateId: selectedPartnerId || undefined,
    feedId: isBuyingView && selectedFeedId ? selectedFeedId : undefined,
    startDate: dateRange.startDate,
    endDate: dateRange.endDate,
    source: viewMode === 'buying' ? ('partner-feed' as const) : undefined,
    partnerType: viewMode,
    deduplicate,
    requireApplication,
    excludeFlaggedConversions,
  }
  const conversionFilters = {
    ...analyticsFilters,
    auditResult: isBuyingView && auditResult ? auditResult : undefined,
  }
  const { data: analytics, isLoading } = useAffiliateAnalytics(analyticsFilters)
  const { data: feedJobCounts, isLoading: feedJobCountsLoading } = useAffiliateFeedJobCounts(
    selectedPartnerId || undefined,
    { enabled: isBuyingView, feedId: isBuyingView && selectedFeedId ? selectedFeedId : undefined }
  )
  const {
    data: conversionPages,
    isLoading: conversionsLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteAffiliateConversions(conversionFilters)

  const conversions = conversionPages?.pages.flatMap((page) => page.data) ?? []
  const conversionTotal = conversionPages?.pages[0]?.pagination.total ?? 0
  const conversionSentinelRef = useRef<HTMLDivElement | null>(null)
  const conversionScrollRef = useRef<HTMLDivElement | null>(null)

  const handleConversionObserver = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      const [entry] = entries
      if (entry.isIntersecting && hasNextPage && !isFetchingNextPage) {
        fetchNextPage()
      }
    },
    [hasNextPage, isFetchingNextPage, fetchNextPage]
  )

  useEffect(() => {
    const sentinel = conversionSentinelRef.current
    const root = conversionScrollRef.current
    if (!sentinel || !root) return
    const observer = new IntersectionObserver(handleConversionObserver, {
      root,
      threshold: 0.1,
    })
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [handleConversionObserver, conversions.length, isLoading])

  const filteredPartners = useMemo(
    () =>
      (partnersData?.data ?? []).filter((partner) =>
        viewMode === 'selling'
          ? !partner.outboundFeedSlug && !partner.landingEnabled
          : !!partner.outboundFeedSlug
      ),
    [partnersData, viewMode]
  )

  const updateAnalyticsParams = useCallback(
    (patch: AnalyticsFilterPatch) => {
      const params = new URLSearchParams(searchParams.toString())
      params.set('tab', 'analytics')
      if (patch.affiliate !== undefined) {
        if (patch.affiliate) params.set('affiliate', patch.affiliate)
        else params.delete('affiliate')
        // Reset feed selection when partner changes
        params.delete('feed')
      }
      if (patch.feed !== undefined) {
        if (patch.feed) params.set('feed', patch.feed)
        else params.delete('feed')
      }
      if (patch.start !== undefined) params.set('start', patch.start)
      if (patch.end !== undefined) params.set('end', patch.end)
      if (patch.dedupe !== undefined) {
        if (patch.dedupe) params.delete('dedupe')
        else params.set('dedupe', '0')
      }
      if (patch.requireApp !== undefined) {
        if (patch.requireApp) params.delete('requireApp')
        else params.set('requireApp', '0')
      }
      if (patch.excludeFlagged !== undefined) {
        if (patch.excludeFlagged) params.delete('excludeFlagged')
        else params.set('excludeFlagged', '0')
      }
      if (patch.audit !== undefined) {
        if (patch.audit) params.set('audit', patch.audit)
        else params.delete('audit')
      }
      router.replace(`?${params.toString()}`, { scroll: false })
    },
    [router, searchParams]
  )

  useEffect(() => {
    const modeFromUrl: ViewMode = viewFromUrl === 'buying' ? 'buying' : 'selling'
    if (modeFromUrl !== viewMode) {
      setViewMode(modeFromUrl)
    }
  }, [viewFromUrl])

  useEffect(() => {
    if (!partnersData || !selectedPartnerId) return
    const modeFromUrl: ViewMode = viewFromUrl === 'buying' ? 'buying' : 'selling'
    if (modeFromUrl !== viewMode) return
    if (filteredPartners.some((partner) => partner.id === selectedPartnerId)) return
    updateAnalyticsParams({ affiliate: '' })
  }, [partnersData, selectedPartnerId, viewFromUrl, viewMode, filteredPartners, updateAnalyticsParams])

  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode)
    setAuditConversion(null)
    const params = new URLSearchParams(searchParams.toString())
    params.set('tab', 'analytics')
    params.delete('affiliate')
    params.delete('feed')
    params.delete('audit')
    if (mode === 'buying') {
      params.set('view', 'buying')
    } else {
      params.delete('view')
    }
    router.replace(`?${params.toString()}`, { scroll: false })
  }

  const handleRunAudit = async () => {
    if (
      !confirm(
        'Queue occupation audits for conversions in the current filter? Unaudited, incomplete, failed, and pending rows will be queued (up to 200). Already passing/flagged rows are skipped.'
      )
    ) {
      return
    }
    await enqueueAudits.mutateAsync({
      affiliateId: selectedPartnerId || undefined,
      feedId: isBuyingView && selectedFeedId ? selectedFeedId : undefined,
      startDate: dateRange.startDate,
      endDate: dateRange.endDate,
      source: 'partner-feed',
      partnerType: 'buying',
      deduplicate,
      requireApplication,
      excludeFlaggedConversions,
      force: false,
    }).catch(() => undefined)
  }

  // Show loading state for selling view; buying still renders so feed job counts can load independently
  if (isLoading && !isBuyingView) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    )
  }

  const chartOptions: ApexCharts.ApexOptions = {
    chart: {
      type: 'area',
      toolbar: {
        show: false,
      },
      zoom: {
        enabled: false,
      },
    },
    dataLabels: {
      enabled: false,
    },
    stroke: {
      curve: 'smooth',
      width: 2,
    },
    fill: {
      type: 'gradient',
      gradient: {
        shadeIntensity: 1,
        opacityFrom: 0.4,
        opacityTo: 0.1,
        stops: [0, 90, 100],
      },
    },
    xaxis: {
      categories: analytics?.clicksOverTime?.map((d) => new Date(d.date).toLocaleDateString()) || [],
      labels: {
        style: {
          colors: '#9ca3af',
        },
      },
    },
    yaxis: isBuyingView
      ? [
        {
          title: { text: 'Clicks', style: { color: '#9ca3af' } },
          labels: { style: { colors: '#9ca3af' } },
        },
        {
          opposite: true,
          title: { text: 'Spend ($)', style: { color: '#9ca3af' } },
          labels: {
            style: { colors: '#9ca3af' },
            formatter: (val: number) => `$${val.toFixed(2)}`,
          },
        },
      ]
      : {
        labels: {
          style: {
            colors: '#9ca3af',
          },
        },
      },
    grid: {
      borderColor: '#374151',
      strokeDashArray: 3,
    },
    tooltip: {
      theme: 'dark',
      x: {
        format: 'dd MMM yyyy',
      },
      y: {
        formatter: function (value) {
          return value !== undefined && value !== null ? value.toString() : '0';
        }
      },
      style: {
        fontSize: '13px',
        fontFamily: 'inherit',
      },
      marker: {
        show: true,
      },
      custom: function ({ series, seriesIndex, dataPointIndex, w }) {
        const date = w.globals.categoryLabels[dataPointIndex];
        const seriesNames = ['Total Clicks', 'Unique IP Addresses', 'Logged In Users', 'Guest Users'];
        const colors = ['#3b82f6', '#8b5cf6', '#10b981', '#f97316'];

        let tooltipHtml = `
          <div style="background: #1f2937; border: 1px solid #374151; border-radius: 8px; padding: 12px; min-width: 200px;">
            <div style="color: #f3f4f6; font-weight: 600; margin-bottom: 8px; font-size: 13px;">
              ${date}
            </div>
        `;

        series.forEach((s: number[], idx: number) => {
          const value = s[dataPointIndex];
          tooltipHtml += `
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;">
              <div style="display: flex; align-items: center; gap: 6px;">
                <span style="width: 10px; height: 10px; background: ${colors[idx]}; border-radius: 2px; display: inline-block;"></span>
                <span style="color: #e5e7eb; font-size: 13px;">${seriesNames[idx]}:</span>
              </div>
              <span style="color: #ffffff; font-weight: 600; font-size: 13px; margin-left: 12px;">${value !== undefined && value !== null ? value : 0}</span>
            </div>
          `;
        });

        tooltipHtml += `</div>`;
        return tooltipHtml;
      }
    },
    colors: isBuyingView
      ? ['#3b82f6', '#f59e0b']
      : ['#3b82f6', '#8b5cf6', '#10b981', '#f97316'],
    legend: {
      show: true,
      position: 'top',
      horizontalAlign: 'left',
      labels: {
        colors: '#9ca3af',
      },
      markers: {
        size: 6,
        offsetX: -2,
      },
    },
  }

  const selectedPartnerName =
    filteredPartners.find((partner) => partner.id === selectedPartnerId)?.name || 'All Partners'

  const selectedFeedName =
    isBuyingView && selectedFeedId
      ? (partnerFeeds?.find((f) => f.id === selectedFeedId)?.name ?? '')
      : ''

  const uniqueJobsInFeeds =
    feedJobCounts?.partners.reduce((sum, partner) => sum + partner.uniqueJobCount, 0) ?? 0

  const handleDownloadReport = () => {
    if (!analytics) return
    downloadBuyingAnalyticsCsv({
      partnerName: selectedPartnerName,
      startDate: dateRange.startDate,
      endDate: dateRange.endDate,
      analytics,
      feedJobCounts,
    })
  }

  const chartSeries = isBuyingView
    ? [
      {
        name: 'Total Clicks',
        type: 'area' as const,
        data: analytics?.clicksOverTime?.map((d) => d.clicks) || [],
      },
      {
        name: 'Total Estimated Spend',
        type: 'line' as const,
        data: analytics?.clicksOverTime?.map((d) => d.estimatedSpend || 0) || [],
      },
    ]
    : [
      {
        name: 'Total Clicks',
        data: analytics?.clicksOverTime?.map((d) => d.clicks) || [],
      },
      {
        name: 'Unique IP Addresses',
        data: analytics?.clicksOverTime?.map((d) => d.uniqueIpAddresses) || [],
      },
      {
        name: 'Logged In Users',
        data: analytics?.clicksOverTime?.map((d) => d.authenticatedClicks) || [],
      },
      {
        name: 'Guest Users',
        data: analytics?.clicksOverTime?.map((d) => d.guestClicks) || [],
      },
    ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Analytics Dashboard</h2>
        <div className="flex flex-wrap items-center gap-2">
          {isBuyingView && (
            <button
              type="button"
              onClick={handleDownloadReport}
              disabled={!analytics}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Download className="w-4 h-4" />
              Download report
            </button>
          )}
          <button
            onClick={() => handleViewModeChange('selling')}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${viewMode === 'selling'
              ? 'bg-primary text-white'
              : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
          >
            Traffic Selling
          </button>
          <button
            onClick={() => handleViewModeChange('buying')}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${viewMode === 'buying'
              ? 'bg-primary text-white'
              : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
          >
            Traffic Buying
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Partner Filter */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Partner
          </label>
          <select
            value={selectedPartnerId}
            onChange={(e) => updateAnalyticsParams({ affiliate: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent dark:bg-gray-800 dark:text-white"
          >
            <option value="">All Partners</option>
            {filteredPartners.map((partner) => (
              <option key={partner.id} value={partner.id}>
                {partner.name}
              </option>
            ))}
          </select>
        </div>

        {/* Feed Filter — only shown in buying view when a partner is selected and has feeds */}
        {isBuyingView && selectedPartnerId && partnerFeeds && partnerFeeds.length > 0 && (
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Feed / Campaign
            </label>
            <select
              value={selectedFeedId}
              onChange={(e) => updateAnalyticsParams({ feed: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent dark:bg-gray-800 dark:text-white"
            >
              <option value="">All Feeds</option>
              {partnerFeeds.map((feed) => (
                <option key={feed.id} value={feed.id}>
                  {feed.name}{!feed.isActive ? ' (inactive)' : ''}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Start Date */}
        <div>
          <DatePicker
            key={`start-${dateRange.startDate}`}
            id="analytics-start-date"
            label="Start Date"
            placeholder="Select start date"
            mode="single"
            defaultDate={dateRange.startDate}
            onChange={(selectedDates) => {
              if (selectedDates && selectedDates.length > 0) {
                // Use the dateString directly from flatpickr to avoid timezone issues
                const dateStr = selectedDates[0] as any
                const start =
                  typeof dateStr === 'string'
                    ? dateStr
                    : `${dateStr.getFullYear()}-${String(dateStr.getMonth() + 1).padStart(2, '0')}-${String(dateStr.getDate()).padStart(2, '0')}`
                if (isIsoDate(start)) updateAnalyticsParams({ start })
              }
            }}
          />
        </div>

        {/* End Date */}
        <div>
          <DatePicker
            key={`end-${dateRange.endDate}`}
            id="analytics-end-date"
            label="End Date"
            placeholder="Select end date"
            mode="single"
            defaultDate={dateRange.endDate}
            onChange={(selectedDates) => {
              if (selectedDates && selectedDates.length > 0) {
                // Use the dateString directly from flatpickr to avoid timezone issues
                const dateStr = selectedDates[0] as any
                const end =
                  typeof dateStr === 'string'
                    ? dateStr
                    : `${dateStr.getFullYear()}-${String(dateStr.getMonth() + 1).padStart(2, '0')}-${String(dateStr.getDate()).padStart(2, '0')}`
                if (isIsoDate(end)) updateAnalyticsParams({ end })
              }
            }}
          />
        </div>
      </div>

      {/* Deduplication & Application filter toggles */}
      <div className="flex flex-wrap items-center gap-6 px-1">
        <ToggleWithTooltip
          label="Deduplicate"
          checked={deduplicate}
          onChange={(value) => updateAnalyticsParams({ dedupe: value })}
          tooltip="Clicks: counts only the first click per unique IP address. CPC spend: sums the cost of that first click per IP (clicks with no recorded IP are excluded). Conversions: keeps only the earliest conversion per unique IP + user name combination. Conversions without a recorded IP address are always included."
        />
        <ToggleWithTooltip
          label="Require Application"
          checked={requireApplication}
          onChange={(value) => updateAnalyticsParams({ requireApp: value })}
          tooltip="Only shows conversions that are linked to a confirmed job application. Conversions recorded via S2S postback or other means without a matching application are excluded."
        />
        <ToggleWithTooltip
          label="Exclude Flagged Conversions"
          checked={excludeFlaggedConversions}
          onChange={(value) => updateAnalyticsParams({ excludeFlagged: value })}
          tooltip="Removes conversions whose occupation audit result is Flagged from counts, CPA spend, and the conversions table. Unaudited, incomplete, pending, failed, and passing conversions are kept. The Flagged chip will show no rows while this is on."
        />
      </div>

      {/* Job Count Cards */}
      {!isBuyingView && (
        <div className="grid grid-cols-1 md:grid-cols-1 gap-4">
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-green-700 dark:text-green-400 font-medium">Active Jobs</p>
                <p className="text-3xl font-bold text-green-900 dark:text-green-300 mt-2">
                  {analytics?.publishedAffiliateJobs?.toLocaleString() ?? 0}
                </p>
                <p className="text-xs text-green-600 dark:text-green-500 mt-1">
                  {selectedPartnerId ? 'Live jobs from this partner' : 'Live jobs across all partners'}
                </p>
              </div>
              <Briefcase className="w-12 h-12 text-green-600 dark:text-green-500" />
            </div>
          </div>
        </div>
      )}

      {isBuyingView ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="border border-gray-200 dark:border-gray-800 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Total Clicks</p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                    {analytics?.totalClicks?.toLocaleString() || 0}
                  </p>
                </div>
                <MousePointerClick className="w-12 h-12 text-gray-400 dark:text-gray-500" />
              </div>
            </div>
            <div className="border border-gray-200 dark:border-gray-800 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Total Conversions</p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                    {analytics?.totalConversions?.toLocaleString() ?? 0}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {analytics?.conversionRate ?? 0}% conversion rate
                  </p>
                </div>
                <CheckCircle className="w-12 h-12 text-gray-400 dark:text-gray-500" />
              </div>
            </div>
            <div className="border border-gray-200 dark:border-gray-800 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Jobs in XML Feed</p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                    {feedJobCountsLoading ? '—' : uniqueJobsInFeeds.toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Live matching jobs
                    {selectedFeedName ? ` — ${selectedFeedName}` : selectedPartnerId ? ' for this partner' : ' across all partners'}
                  </p>
                </div>
                <Briefcase className="w-12 h-12 text-gray-400 dark:text-gray-500" />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="border border-gray-200 dark:border-gray-800 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Total Estimated Spend</p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                    ${(analytics?.estimatedSpend ?? 0).toFixed(2)}
                  </p>
                </div>
                <DollarSign className="w-12 h-12 text-gray-400 dark:text-gray-500" />
              </div>
            </div>
            <div className="border border-gray-200 dark:border-gray-800 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Total CPC Spend</p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                    ${(analytics?.cpcSpend ?? 0).toFixed(2)}
                  </p>
                </div>
                <DollarSign className="w-12 h-12 text-gray-400 dark:text-gray-500" />
              </div>
            </div>
            <div className="border border-gray-200 dark:border-gray-800 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Total CPA Spend</p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                    ${(analytics?.totalCpaSpend ?? 0).toFixed(2)}
                  </p>
                </div>
                <DollarSign className="w-12 h-12 text-gray-400 dark:text-gray-500" />
              </div>
            </div>
          </div>

          <div className="border border-gray-200 dark:border-gray-800 rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800">
              <div className="flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-primary" />
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Jobs in XML Feed{selectedFeedName ? ` — ${selectedFeedName}` : ''}
                </h3>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Live matching jobs per job target. Rule counts can overlap; unique jobs is the actual XML feed size.
                {selectedFeedId && ' Showing one feed only.'}
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-900/50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Partner
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Job Target
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Occupation
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Keyword
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Specialty
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Work Setting
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      States
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Cities
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Matching Jobs
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-transparent divide-y divide-gray-200 dark:divide-gray-800">
                  {feedJobCountsLoading ? (
                    <tr>
                      <td colSpan={9} className="px-6 py-12 text-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                      </td>
                    </tr>
                  ) : feedJobCounts?.partners?.length ? (
                    feedJobCounts.partners.flatMap((partner) => {
                      const targetRows =
                        partner.targets.length > 0
                          ? partner.targets.map((target) => (
                            <tr
                              key={target.ruleId}
                              className="hover:bg-gray-50 dark:hover:bg-gray-900/30 transition-colors"
                            >
                              <td className="px-6 py-4">
                                <div className="text-sm text-gray-700 dark:text-gray-300 capitalize">
                                  {partner.partnerName}
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <div className="text-sm font-medium text-gray-900 dark:text-white">
                                  {target.ruleGroupLabel || '—'}
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <div className="text-sm text-gray-700 dark:text-gray-300">
                                  {target.occupationName || '—'}
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <div className="text-sm text-gray-700 dark:text-gray-300">
                                  {target.keyword || '—'}
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <div className="text-sm text-gray-700 dark:text-gray-300">
                                  {target.specialtyName || '—'}
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <div className="text-sm text-gray-700 dark:text-gray-300">
                                  {target.workSetting || '—'}
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <div className="text-sm text-gray-700 dark:text-gray-300">
                                  {formatFeedRuleStates(target.states)}
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <div className="text-sm text-gray-700 dark:text-gray-300">
                                  {formatFeedRuleCities(target.cities, target.cityRadiusMiles)}
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-right">
                                <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-full text-sm font-medium">
                                  <Briefcase className="w-3 h-3" />
                                  {target.jobCount.toLocaleString()}
                                </span>
                              </td>
                            </tr>
                          ))
                          : [
                            <tr key={`${partner.partnerId}-empty`}>
                              <td className="px-6 py-4">
                                <div className="text-sm text-gray-700 dark:text-gray-300 capitalize">
                                  {partner.partnerName}
                                </div>
                              </td>
                              <td colSpan={7} className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">
                                No active job targets
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-right">
                                <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-full text-sm font-medium">
                                  <Briefcase className="w-3 h-3" />
                                  0
                                </span>
                              </td>
                            </tr>,
                          ]
                      return [
                        ...targetRows,
                        <tr
                          key={`${partner.partnerId}-unique`}
                          className="bg-gray-50 dark:bg-gray-900/40"
                        >
                          <td className="px-6 py-3" colSpan={8}>
                            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                              Unique jobs for {partner.partnerName}
                            </span>
                          </td>
                          <td className="px-6 py-3 whitespace-nowrap text-right">
                            <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded-full text-sm font-medium">
                              {partner.uniqueJobCount.toLocaleString()}
                            </span>
                          </td>
                        </tr>,
                      ]
                    })
                  ) : (
                    <tr>
                      <td colSpan={9} className="px-6 py-12 text-center text-gray-500 dark:text-gray-400">
                        No buying partners with an outbound feed
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Metrics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-blue-700 dark:text-blue-400 font-medium">Total Clicks</p>
                  <p className="text-3xl font-bold text-blue-900 dark:text-blue-300 mt-2">
                    {analytics?.totalClicks?.toLocaleString() || 0}
                  </p>
                </div>
                <MousePointerClick className="w-12 h-12 text-blue-600 dark:text-blue-500" />
              </div>
            </div>

            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-green-700 dark:text-green-400 font-medium">
                    Logged In User Clicks
                  </p>
                  <p className="text-3xl font-bold text-green-900 dark:text-green-300 mt-2">
                    {analytics?.authenticatedClicks?.toLocaleString() || 0}
                  </p>
                </div>
                <MousePointerClick className="w-12 h-12 text-green-600 dark:text-green-500" />
              </div>
            </div>

            <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-orange-700 dark:text-orange-400 font-medium">
                    Guest User Clicks
                  </p>
                  <p className="text-3xl font-bold text-orange-900 dark:text-orange-300 mt-2">
                    {analytics?.guestClicks?.toLocaleString() || 0}
                  </p>
                </div>
                <MousePointerClick className="w-12 h-12 text-orange-600 dark:text-orange-500" />
              </div>
            </div>

            <div className="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-purple-700 dark:text-purple-400 font-medium">
                    Unique IP Address Clicks
                  </p>
                  <p className="text-3xl font-bold text-purple-900 dark:text-purple-300 mt-2">
                    {analytics?.uniqueIpAddresses?.toLocaleString() || 0}
                  </p>
                </div>
                <MousePointerClick className="w-12 h-12 text-purple-600 dark:text-purple-500" />
              </div>
            </div>
          </div>

          {/* Redirect Metrics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-indigo-700 dark:text-indigo-400 font-medium">Auto-Redirects</p>
                  <p className="text-3xl font-bold text-indigo-900 dark:text-indigo-300 mt-2">
                    {analytics?.autoRedirectClicks?.toLocaleString() || 0}
                  </p>
                  <p className="text-xs text-indigo-600 dark:text-indigo-500 mt-1">
                    Automated job redirects
                  </p>
                </div>
                <TrendingUp className="w-12 h-12 text-indigo-600 dark:text-indigo-500" />
              </div>
            </div>

            <div className="bg-cyan-50 dark:bg-cyan-900/20 border border-cyan-200 dark:border-cyan-800 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-cyan-700 dark:text-cyan-400 font-medium">Manual Clicks</p>
                  <p className="text-3xl font-bold text-cyan-900 dark:text-cyan-300 mt-2">
                    {analytics?.manualClicks?.toLocaleString() || 0}
                  </p>
                  <p className="text-xs text-cyan-600 dark:text-cyan-500 mt-1">
                    User-initiated clicks
                  </p>
                </div>
                <MousePointerClick className="w-12 h-12 text-cyan-600 dark:text-cyan-500" />
              </div>
            </div>
          </div>

          {/* Conversion Metrics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-emerald-700 dark:text-emerald-400 font-medium">Total Conversions</p>
                  <p className="text-3xl font-bold text-emerald-900 dark:text-emerald-300 mt-2">
                    {analytics?.totalConversions?.toLocaleString() ?? 0}
                  </p>
                  <p className="text-xs text-emerald-600 dark:text-emerald-500 mt-1">S2S postback receipts</p>
                </div>
                <CheckCircle className="w-12 h-12 text-emerald-600 dark:text-emerald-500" />
              </div>
            </div>

            <div className="bg-teal-50 dark:bg-teal-900/20 border border-teal-200 dark:border-teal-800 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-teal-700 dark:text-teal-400 font-medium">Conversion Rate</p>
                  <p className="text-3xl font-bold text-teal-900 dark:text-teal-300 mt-2">
                    {analytics?.conversionRate ?? 0}%
                  </p>
                  <p className="text-xs text-teal-600 dark:text-teal-500 mt-1">Conversions / Clicks</p>
                </div>
                <BarChart2 className="w-12 h-12 text-teal-600 dark:text-teal-500" />
              </div>
            </div>

            <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-yellow-700 dark:text-yellow-400 font-medium">Total Payout</p>
                  <p className="text-3xl font-bold text-yellow-900 dark:text-yellow-300 mt-2">
                    ${(analytics?.totalPayout ?? 0).toFixed(2)}
                  </p>
                  <p className="text-xs text-yellow-600 dark:text-yellow-500 mt-1">Earned from conversions</p>
                </div>
                <DollarSign className="w-12 h-12 text-yellow-600 dark:text-yellow-500" />
              </div>
            </div>
          </div>
        </>
      )}

      {/* Clicks Over Time Chart */}
      <div className="border border-gray-200 dark:border-gray-800 rounded-lg p-6">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-5 h-5 text-primary" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            {isBuyingView ? 'Traffic Buying Over Time' : 'Traffic Selling Over Time'}
          </h3>
        </div>
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          </div>
        ) : analytics?.clicksOverTime && analytics.clicksOverTime.length > 0 ? (
          <Chart
            options={chartOptions}
            series={chartSeries}
            type="area"
            height={350}
          />
        ) : (
          <div className="text-center py-12 text-gray-500 dark:text-gray-400">
            No data available for selected period
          </div>
        )}
      </div>

      {/* Top Performing Jobs */}
      <div className="border border-gray-200 dark:border-gray-800 rounded-lg">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-yellow-500" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Top Performing Jobs
            </h3>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-900/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Rank
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Job Title
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Partner
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Total Clicks
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Unique IPs
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-transparent divide-y divide-gray-200 dark:divide-gray-800">
              {analytics?.topJobs && analytics.topJobs.length > 0 ? (
                analytics.topJobs.map((job, index) => (
                  <tr
                    key={job.jobId}
                    className="hover:bg-gray-50 dark:hover:bg-gray-900/30 transition-colors"
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        {index === 0 && (
                          <span className="text-yellow-500 font-bold text-lg">🥇</span>
                        )}
                        {index === 1 && (
                          <span className="text-gray-400 font-bold text-lg">🥈</span>
                        )}
                        {index === 2 && (
                          <span className="text-orange-600 font-bold text-lg">🥉</span>
                        )}
                        {index > 2 && (
                          <span className="text-gray-500 dark:text-gray-400 font-medium">
                            {index + 1}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <a
                        href={`/admin/jobs?name=${job.jobId}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm font-medium text-primary hover:underline"
                      >
                        {job.title}
                      </a>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-700 dark:text-gray-300 capitalize">
                        {job.affiliate?.name || 'N/A'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded-full text-sm font-medium">
                        <MousePointerClick className="w-3 h-3" />
                        {job.clicks}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <span className="inline-flex items-center gap-1 px-2 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 rounded-full text-sm font-medium">
                        <MousePointerClick className="w-3 h-3" />
                        {job.uniqueIpAddresses || 0}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-gray-500 dark:text-gray-400">
                    No data available
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Top Performing Links */}
      <div className="border border-gray-200 dark:border-gray-800 rounded-lg">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-yellow-500" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Top Performing Links
            </h3>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-900/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Rank
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Link Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Partner
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Total Clicks
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Unique IPs
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-transparent divide-y divide-gray-200 dark:divide-gray-800">
              {analytics?.topLinks && analytics.topLinks.length > 0 ? (
                analytics.topLinks.map((link, index) => (
                  <tr
                    key={link.linkId}
                    className="hover:bg-gray-50 dark:hover:bg-gray-900/30 transition-colors"
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        {index === 0 && (
                          <span className="text-yellow-500 font-bold text-lg">🥇</span>
                        )}
                        {index === 1 && (
                          <span className="text-gray-400 font-bold text-lg">🥈</span>
                        )}
                        {index === 2 && (
                          <span className="text-orange-600 font-bold text-lg">🥉</span>
                        )}
                        {index > 2 && (
                          <span className="text-gray-500 dark:text-gray-400 font-medium">
                            {index + 1}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {link.name}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-700 dark:text-gray-300 capitalize">
                        {link.affiliate?.name || 'N/A'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded-full text-sm font-medium">
                        <MousePointerClick className="w-3 h-3" />
                        {link.clicks}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <span className="inline-flex items-center gap-1 px-2 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 rounded-full text-sm font-medium">
                        <MousePointerClick className="w-3 h-3" />
                        {link.uniqueIpAddresses || 0}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-gray-500 dark:text-gray-400">
                    No data available
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Redirects by Job Title */}
      {!isBuyingView && analytics?.redirectsByJobTitle && analytics.redirectsByJobTitle.length > 0 && (
        <div className="border border-gray-200 dark:border-gray-800 rounded-lg">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-500" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Auto-Redirects by Job Title
              </h3>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-900/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Rank
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Job Title
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Auto-Redirects
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    % of Total Auto-Redirects
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-transparent divide-y divide-gray-200 dark:divide-gray-800">
                {analytics.redirectsByJobTitle.map((item, index) => (
                  <tr
                    key={item.jobTitle}
                    className="hover:bg-gray-50 dark:hover:bg-gray-900/30 transition-colors"
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-gray-700 dark:text-gray-300 font-medium">
                        {index + 1}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {item.jobTitle}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <span className="inline-flex items-center gap-1 px-2 py-1 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 rounded-full text-sm font-medium">
                        <TrendingUp className="w-3 h-3" />
                        {item.count}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <span className="text-sm text-gray-700 dark:text-gray-300 font-medium">
                        {analytics.autoRedirectClicks
                          ? ((item.count / analytics.autoRedirectClicks) * 100).toFixed(1)
                          : 0}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Conversions Table */}
      <div className="border border-gray-200 dark:border-gray-800 rounded-lg">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800 space-y-3">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-emerald-500" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Conversions</h3>
            <span className="ml-auto text-sm text-gray-500 dark:text-gray-400">
              {conversionsLoading
                ? 'Loading…'
                : `${conversions.length.toLocaleString()} of ${conversionTotal.toLocaleString()}`}
            </span>
            {isBuyingView && canCreate && (
              <button
                type="button"
                onClick={handleRunAudit}
                disabled={enqueueAudits.isPending}
                className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
              >
                <ShieldCheck className={`w-4 h-4 ${enqueueAudits.isPending ? 'animate-pulse' : ''}`} />
                Run Audit
              </button>
            )}
          </div>
          {isBuyingView && (
            <div className="flex flex-wrap gap-2">
              {AUDIT_FILTERS.map((filter) => (
                <button
                  key={filter.id || 'all'}
                  type="button"
                  onClick={() => updateAnalyticsParams({ audit: filter.id })}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${auditResult === filter.id
                    ? 'bg-primary text-white'
                    : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                    }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          )}
        </div>
        <div ref={conversionScrollRef} className="overflow-auto max-h-[32rem]">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-900/50 sticky top-0 z-10">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Job Title</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Application ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Candidate ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">IP Address</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Partner</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Payout</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Partner Conv. ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Converted At</th>
                {isBuyingView && (
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Audit</th>
                )}
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-transparent divide-y divide-gray-200 dark:divide-gray-800">
              {conversionsLoading && conversions.length === 0 ? (
                <tr>
                  <td colSpan={isBuyingView ? 9 : 8} className="px-6 py-12 text-center text-gray-500 dark:text-gray-400">
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                    </div>
                  </td>
                </tr>
              ) : conversions.length > 0 ? (
                conversions.map((c) => (
                  <tr key={c.id} className="hover:bg-gray-50 dark:hover:bg-gray-900/30 transition-colors">
                    <td className="px-6 py-4">
                      <a
                        href={`/admin/jobs?name=${c.jobPostId}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm font-medium text-primary hover:underline"
                      >
                        {c.jobTitle}
                      </a>
                    </td>
                    <td className="px-6 py-4">
                      {c.applicationId ? (
                        <a
                          href={`/admin/applications/details/${c.applicationId}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm font-mono text-primary hover:underline"
                        >
                          {c.applicationId}
                        </a>
                      ) : (
                        <span className="text-sm text-gray-400 dark:text-gray-600">&mdash;</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {c.candidateId ? (
                        <a
                          href={`/admin/job-seekers/details/${c.candidateId}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm font-mono text-primary hover:underline"
                        >
                          {c.candidateId}
                        </a>
                      ) : (
                        <span className="text-sm text-gray-400 dark:text-gray-600">&mdash;</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {c.ipAddress ? (
                        <span className="text-sm font-mono text-gray-700 dark:text-gray-300">
                          {c.ipAddress}
                        </span>
                      ) : (
                        <span className="text-sm text-gray-400 dark:text-gray-600">&mdash;</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-gray-700 dark:text-gray-300 capitalize">{c.partner}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      {c.payout != null ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 rounded-full text-sm font-medium">
                          <DollarSign className="w-3 h-3" />
                          {c.payout.toFixed(2)}
                        </span>
                      ) : (
                        <span className="text-sm text-gray-400 dark:text-gray-600">&mdash;</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-gray-500 dark:text-gray-400 font-mono">
                        {c.partnerConversionId ?? <span className="text-gray-400">&mdash;</span>}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        {new Date(c.convertedAt).toLocaleString()}
                      </span>
                    </td>
                    {isBuyingView && (
                      <td className="px-6 py-4 whitespace-nowrap">
                        <AuditBadge
                          audit={c.audit}
                          onClick={c.audit ? () => setAuditConversion(c) : undefined}
                        />
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={isBuyingView ? 9 : 8} className="px-6 py-12 text-center text-gray-500 dark:text-gray-400">
                    No conversions recorded yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          <div ref={conversionSentinelRef} className="h-1" />
          {isFetchingNextPage && (
            <div className="flex justify-center py-3">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary" />
            </div>
          )}
        </div>
      </div>

      {isBuyingView && (
        <ConversionAuditDrawer
          conversion={auditConversion}
          onClose={() => setAuditConversion(null)}
        />
      )}
    </div>
  )
}
