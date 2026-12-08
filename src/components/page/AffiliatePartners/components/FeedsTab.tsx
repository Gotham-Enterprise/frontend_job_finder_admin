'use client'

import React, { useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  useAffiliatePartners,
  usePartnerFeeds,
  useCreateFeed,
  useUpdateFeed,
  useDeleteFeed,
  useRebuildFeed,
  useFeedRules,
  useCreateFeedRuleForFeed,
  useUpdateFeedRuleForFeed,
  useDeleteFeedRuleForFeed,
  useCloneFeedRuleForFeed,
} from '@/services/hooks/useAffiliates'
import type {
  AffiliateOutboundFeed,
  AffiliatePartnerFeedRule,
  CreateFeedData,
  CreateFeedRuleData,
} from '@/services/api/affiliates'
import {
  Plus,
  Edit2,
  Trash2,
  ListChecks,
  Copy,
  Rss,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  CheckCircle,
  XCircle,
  Link as LinkIcon,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react'
import FeedModal from './FeedModal'
import FeedRuleModal from './FeedRuleModal'
import { useAffiliatePermissions } from '@/hooks/useAffiliatePermissions'
import { formatFeedRuleCities } from '../utils/formatFeedRuleCities'

// ───────────────────────────────────────────
// Feed Rules sub-panel (per feed)
// ───────────────────────────────────────────
function FeedRulesPanel({
  feed,
  partnerId,
}: {
  feed: AffiliateOutboundFeed
  partnerId: string
}) {
  const { canCreate, canUpdate, canDelete } = useAffiliatePermissions()
  const [isRuleModalOpen, setIsRuleModalOpen] = useState(false)
  const [editingRule, setEditingRule] = useState<AffiliatePartnerFeedRule | null>(null)

  const { data: rules, isLoading } = useFeedRules(feed.id)
  const createMutation = useCreateFeedRuleForFeed()
  const updateMutation = useUpdateFeedRuleForFeed()
  const deleteMutation = useDeleteFeedRuleForFeed()
  const cloneMutation = useCloneFeedRuleForFeed()

  const handleCreate = () => {
    setEditingRule(null)
    setIsRuleModalOpen(true)
  }

  const handleEdit = (rule: AffiliatePartnerFeedRule) => {
    setEditingRule(rule)
    setIsRuleModalOpen(true)
  }

  const handleDelete = async (rule: AffiliatePartnerFeedRule) => {
    if (confirm('Delete this feed rule?')) {
      await deleteMutation.mutateAsync({ ruleId: rule.id, feedId: feed.id, partnerId })
    }
  }

  const handleClone = async (rule: AffiliatePartnerFeedRule) => {
    await cloneMutation.mutateAsync({ ruleId: rule.id, feedId: feed.id, partnerId })
  }

  const handleSubmitRule = async (data: CreateFeedRuleData) => {
    if (editingRule) {
      await updateMutation.mutateAsync({ ruleId: editingRule.id, feedId: feed.id, partnerId, data })
    } else {
      await createMutation.mutateAsync({ feedId: feed.id, partnerId, data })
    }
    setIsRuleModalOpen(false)
  }

  if (isLoading) {
    return (
      <div className="flex justify-center py-6">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
      </div>
    )
  }

  return (
    <div className="border-t border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/20 p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Feed Rules ({rules?.length ?? 0})
        </span>
        {canCreate && (
          <button
            onClick={handleCreate}
            className="flex items-center gap-1 px-3 py-1.5 text-xs bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-3 h-3" />
            Add Rule
          </button>
        )}
      </div>

      {!rules || rules.length === 0 ? (
        <div className="text-center py-6">
          <ListChecks className="w-8 h-8 text-gray-400 mx-auto mb-2" />
          <p className="text-sm text-gray-500 dark:text-gray-400">No rules — this feed will return 0 jobs</p>
          {canCreate && (
            <button
              onClick={handleCreate}
              className="mt-2 text-primary hover:text-primary/80 text-xs font-medium"
            >
              Add first rule
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
          <table className="w-full text-xs">
            <thead className="bg-gray-100 dark:bg-gray-800">
              <tr>
                {['Label', 'Occupation', 'Keyword', 'Specialty', 'Work Setting', 'States', 'Cities', 'CPC', 'CPA', 'Active', ''].map(
                  (h) => (
                    <th key={h} className="px-3 py-2 text-left font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide whitespace-nowrap">
                      {h}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-transparent divide-y divide-gray-100 dark:divide-gray-800">
              {rules.map((rule) => (
                <tr key={rule.id} className="hover:bg-gray-50 dark:hover:bg-gray-900/30">
                  <td className="px-3 py-2 text-gray-900 dark:text-white">{rule.ruleGroupLabel || '—'}</td>
                  <td className="px-3 py-2 text-gray-700 dark:text-gray-300">{rule.occupationName || '—'}</td>
                  <td className="px-3 py-2 text-gray-700 dark:text-gray-300">{rule.keyword || '—'}</td>
                  <td className="px-3 py-2 text-gray-700 dark:text-gray-300">{rule.specialtyName || '—'}</td>
                  <td className="px-3 py-2 text-gray-700 dark:text-gray-300">{rule.workSetting || '—'}</td>
                  <td className="px-3 py-2 text-gray-700 dark:text-gray-300">
                    {rule.states.length === 0 ? 'All' : rule.states.join(', ')}
                  </td>
                  <td className="px-3 py-2 text-gray-700 dark:text-gray-300">
                    {formatFeedRuleCities(rule.cities, rule.cityRadiusMiles)}
                  </td>
                  <td className="px-3 py-2 text-gray-700 dark:text-gray-300">
                    {rule.cpc != null ? `$${rule.cpc.toFixed(2)}` : '—'}
                  </td>
                  <td className="px-3 py-2 text-gray-700 dark:text-gray-300">
                    {rule.cpa != null ? `$${rule.cpa.toFixed(2)}` : '—'}
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={`inline-flex px-1.5 py-0.5 rounded-full text-xs font-medium ${
                        rule.isActive
                          ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                          : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                      }`}
                    >
                      {rule.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-1">
                      {canCreate && (
                        <button
                          onClick={() => handleClone(rule)}
                          className="text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors"
                          title="Clone"
                          disabled={cloneMutation.isPending}
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {canUpdate && (
                        <button
                          onClick={() => handleEdit(rule)}
                          className="text-primary hover:text-primary/80 transition-colors"
                          title="Edit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          onClick={() => handleDelete(rule)}
                          className="text-red-500 hover:text-red-700 transition-colors"
                          title="Delete"
                          disabled={deleteMutation.isPending}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <FeedRuleModal
        isOpen={isRuleModalOpen}
        onClose={() => setIsRuleModalOpen(false)}
        rule={editingRule}
        onSubmit={handleSubmitRule}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
      />
    </div>
  )
}

// ───────────────────────────────────────────
// Single Feed Row (card)
// ───────────────────────────────────────────
function FeedRow({
  feed,
  partnerId,
  onEdit,
  onDelete,
  onRebuild,
  onToggleActive,
  isRebuilding,
  isToggling,
}: {
  feed: AffiliateOutboundFeed
  partnerId: string
  onEdit: (feed: AffiliateOutboundFeed) => void
  onDelete: (feed: AffiliateOutboundFeed) => void
  onRebuild: (feed: AffiliateOutboundFeed) => void
  onToggleActive: (feed: AffiliateOutboundFeed) => void
  isRebuilding: boolean
  isToggling: boolean
}) {
  const { canUpdate, canDelete } = useAffiliatePermissions()
  const [expanded, setExpanded] = useState(false)

  // feedUrl is the XML download link: {API_URL}/feeds/{slug}/{filename}
  // returned directly from the backend in the listFeeds response
  const feedUrl = feed.feedUrl || null

  const copyUrl = () => {
    if (feedUrl) {
      navigator.clipboard.writeText(feedUrl)
    }
  }

  const statusIcon = () => {
    if (!feed.lastBuildStatus) return null
    if (feed.lastBuildStatus === 'success') return <CheckCircle className="w-3.5 h-3.5 text-green-500" />
    if (feed.lastBuildStatus === 'failed') return <XCircle className="w-3.5 h-3.5 text-red-500" />
    if (feed.lastBuildStatus === 'in_progress') return <RefreshCw className="w-3.5 h-3.5 text-blue-500 animate-spin" />
    return null
  }

  return (
    <div className={`border rounded-lg overflow-hidden ${feed.isActive ? 'border-gray-200 dark:border-gray-700' : 'border-gray-200 dark:border-gray-700 opacity-70'}`}>
      {/* Feed header row */}
      <div className="flex items-start gap-3 p-4 bg-white dark:bg-gray-900/40">
        {/* Expand toggle */}
        <button
          onClick={() => setExpanded((v) => !v)}
          className="mt-0.5 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors flex-shrink-0"
          title={expanded ? 'Collapse rules' : 'Expand rules'}
        >
          {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>

        {/* Feed info */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-sm font-semibold text-gray-900 dark:text-white">{feed.name}</span>

            {/* Active / Inactive badge */}
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                feed.isActive
                  ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                  : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
              }`}
            >
              <Rss className="w-3 h-3" />
              {feed.isActive ? 'Active' : 'Inactive'}
            </span>

            {/* Build status */}
            {feed.lastBuildStatus && (
              <span className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                {statusIcon()}
                <span className="capitalize">{feed.lastBuildStatus.replace('_', ' ')}</span>
              </span>
            )}

            {/* Job count */}
            {feed.jobCount != null && (
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {feed.jobCount.toLocaleString()} jobs
              </span>
            )}

            {/* Rule count */}
            {feed._count?.feedRules != null && (
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {feed._count.feedRules} rule{feed._count.feedRules !== 1 ? 's' : ''}
              </span>
            )}
          </div>

          {/* XML download URL */}
          {feedUrl && (
            <div className="flex items-center gap-1 mt-1">
              <span className="text-xs text-gray-400 dark:text-gray-500 flex-shrink-0">XML:</span>
              <code className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-xs">
                {feedUrl}
              </code>
              <button
                onClick={copyUrl}
                className="text-gray-400 hover:text-primary transition-colors flex-shrink-0"
                title="Copy XML feed download URL"
              >
                <LinkIcon className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* Cron */}
          {feed.cronExpression && (
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 font-mono">
              {feed.cronExpression} {feed.timezone ? `(${feed.timezone})` : ''}
            </p>
          )}

          {/* Last built */}
          {feed.lastBuiltAt && (
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
              Last built: {new Date(feed.lastBuiltAt).toLocaleString()}
            </p>
          )}
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-1 flex-shrink-0">
          {/* Toggle active */}
          {canUpdate && (
            <button
              onClick={() => onToggleActive(feed)}
              disabled={isToggling}
              className={`p-1.5 rounded-lg transition-colors disabled:opacity-50 ${
                feed.isActive
                  ? 'text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20'
                  : 'text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
              }`}
              title={feed.isActive ? 'Deactivate feed' : 'Activate feed'}
            >
              {feed.isActive ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
            </button>
          )}

          {/* Rebuild */}
          {canUpdate && (
            <button
              onClick={() => onRebuild(feed)}
              disabled={isRebuilding || feed.lastBuildStatus === 'in_progress'}
              className="p-1.5 text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-900/20 rounded-lg transition-colors disabled:opacity-50"
              title="Rebuild feed now"
            >
              <RefreshCw className={`w-4 h-4 ${isRebuilding ? 'animate-spin' : ''}`} />
            </button>
          )}

          {/* Edit */}
          {canUpdate && (
            <button
              onClick={() => onEdit(feed)}
              className="p-1.5 text-primary hover:bg-primary/10 rounded-lg transition-colors"
              title="Edit feed settings"
            >
              <Edit2 className="w-4 h-4" />
            </button>
          )}

          {/* Delete */}
          {canDelete && (
            <button
              onClick={() => onDelete(feed)}
              className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
              title="Delete feed"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Expandable rules section */}
      {expanded && <FeedRulesPanel feed={feed} partnerId={partnerId} />}
    </div>
  )
}

// ───────────────────────────────────────────
// Main FeedsTab component
// ───────────────────────────────────────────
export default function FeedsTab() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { canCreate } = useAffiliatePermissions()
  const partnerFromUrl = searchParams.get('partner') ?? ''

  const [isFeedModalOpen, setIsFeedModalOpen] = useState(false)
  const [editingFeed, setEditingFeed] = useState<AffiliateOutboundFeed | null>(null)
  const [rebuildingFeedId, setRebuildingFeedId] = useState<string | null>(null)
  const [togglingFeedId, setTogglingFeedId] = useState<string | null>(null)

  const { data: partnersData, isLoading: loadingPartners } = useAffiliatePartners({ limit: 100 })

  const selectedPartnerId = useMemo(() => {
    const all = partnersData?.data ?? []
    if (!all.length) return ''
    if (all.some((p) => p.id === partnerFromUrl)) return partnerFromUrl
    return all[0].id
  }, [partnersData, partnerFromUrl])

  const { data: feeds, isLoading: loadingFeeds } = usePartnerFeeds(selectedPartnerId)
  const createMutation = useCreateFeed()
  const updateMutation = useUpdateFeed()
  const deleteMutation = useDeleteFeed()
  const rebuildMutation = useRebuildFeed()

  const setPartner = (partnerId: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('tab', 'feeds')
    if (partnerId) params.set('partner', partnerId)
    else params.delete('partner')
    router.replace(`?${params.toString()}`, { scroll: false })
  }

  const handleCreateFeed = () => {
    setEditingFeed(null)
    setIsFeedModalOpen(true)
  }

  const handleEditFeed = (feed: AffiliateOutboundFeed) => {
    setEditingFeed(feed)
    setIsFeedModalOpen(true)
  }

  const handleDeleteFeed = async (feed: AffiliateOutboundFeed) => {
    if (confirm(`Delete feed "${feed.name}"? This will also delete all its rules.`)) {
      await deleteMutation.mutateAsync({ feedId: feed.id, partnerId: selectedPartnerId })
    }
  }

  const handleRebuildFeed = async (feed: AffiliateOutboundFeed) => {
    if (!feed.isActive) {
      alert('This feed is inactive. Activate it first before rebuilding.')
      return
    }
    setRebuildingFeedId(feed.id)
    try {
      await rebuildMutation.mutateAsync({ feedId: feed.id, partnerId: selectedPartnerId })
    } finally {
      setRebuildingFeedId(null)
    }
  }

  const handleToggleActive = async (feed: AffiliateOutboundFeed) => {
    setTogglingFeedId(feed.id)
    try {
      await updateMutation.mutateAsync({
        feedId: feed.id,
        partnerId: selectedPartnerId,
        data: { isActive: !feed.isActive },
      })
    } finally {
      setTogglingFeedId(null)
    }
  }

  const handleSubmitFeed = async (data: CreateFeedData) => {
    if (editingFeed) {
      await updateMutation.mutateAsync({
        feedId: editingFeed.id,
        partnerId: selectedPartnerId,
        data,
      })
    } else {
      await createMutation.mutateAsync({ partnerId: selectedPartnerId, data })
    }
    setIsFeedModalOpen(false)
  }

  if (loadingPartners) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
      </div>
    )
  }

  const partners = partnersData?.data ?? []

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Outbound Feeds</h2>
        {canCreate && (
          <button
            onClick={handleCreateFeed}
            disabled={!selectedPartnerId}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            New Feed
          </button>
        )}
      </div>

      {/* Partner picker */}
      <div className="max-w-md">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
          Partner
        </label>
        <select
          value={selectedPartnerId}
          onChange={(e) => setPartner(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent dark:bg-gray-800 dark:text-white"
        >
          <option value="">Select a partner</option>
          {partners.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {/* Feeds list */}
      {loadingFeeds ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : !selectedPartnerId ? (
        <div className="text-center py-12 text-gray-500 dark:text-gray-400">
          Select a partner to view their feeds
        </div>
      ) : feeds && feeds.length > 0 ? (
        <div className="space-y-3">
          {feeds.map((feed) => (
            <FeedRow
              key={feed.id}
              feed={feed}
              partnerId={selectedPartnerId}
              onEdit={handleEditFeed}
              onDelete={handleDeleteFeed}
              onRebuild={handleRebuildFeed}
              onToggleActive={handleToggleActive}
              isRebuilding={rebuildingFeedId === feed.id}
              isToggling={togglingFeedId === feed.id}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <Rss className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <p className="text-gray-500 dark:text-gray-400">No feeds for this partner</p>
          {canCreate && (
            <button
              onClick={handleCreateFeed}
              className="mt-4 text-primary hover:text-primary/80 text-sm font-medium"
            >
              Create the first feed
            </button>
          )}
        </div>
      )}

      {/* Feed modal */}
      <FeedModal
        isOpen={isFeedModalOpen}
        onClose={() => setIsFeedModalOpen(false)}
        feed={editingFeed}
        onSubmit={handleSubmitFeed}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
      />
    </div>
  )
}
