'use client'

import React, { useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { X } from 'lucide-react'
import type { AffiliateOutboundFeed, CreateFeedData } from '@/services/api/affiliates'
import { useAllPartnerFeeds } from '@/services/hooks/useAffiliates'
import Select from '@/components/form/Select'

interface FeedModalProps {
  isOpen: boolean
  onClose: () => void
  feed: AffiliateOutboundFeed | null
  onSubmit: (data: CreateFeedData) => void
  isSubmitting: boolean
}

type FeedFormData = CreateFeedData

function formatTemplateFeedLabel(feed: {
  name: string
  isActive: boolean
  _count: { feedRules: number }
}) {
  const count = feed._count.feedRules
  const rules = `${count} rule${count !== 1 ? 's' : ''}`
  const inactive = feed.isActive ? '' : ' (inactive)'
  return `${feed.name}${inactive} (${rules})`
}

export default function FeedModal({
  isOpen,
  onClose,
  feed,
  onSubmit,
  isSubmitting,
}: FeedModalProps) {
  const isCreate = !feed
  const { data: templateFeeds, isLoading: loadingTemplates } = useAllPartnerFeeds(isOpen && isCreate)

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FeedFormData>()

  const copyRulesFromFeedId = watch('copyRulesFromFeedId') || ''

  useEffect(() => {
    if (feed) {
      reset({
        name: feed.name,
        cronExpression: feed.cronExpression || '0 5 * * *',
        timezone: feed.timezone || 'UTC',
        useFlatXml: feed.useFlatXml,
        isActive: feed.isActive,
      })
    } else {
      reset({
        name: '',
        cronExpression: '0 5 * * *',
        timezone: 'UTC',
        useFlatXml: true,
        isActive: true,
        copyRulesFromFeedId: '',
      })
    }
  }, [feed, reset])

  const templateGroups = useMemo(() => {
    const noneGroup = {
      label: 'No template',
      options: [{ value: '', label: 'None — start with empty rules' }],
    }
    const feeds = templateFeeds ?? []
    if (!feeds.length) return [noneGroup]

    const byPartner = new Map<string, { label: string; options: { value: string; label: string }[] }>()
    for (const template of feeds) {
      let group = byPartner.get(template.affiliatePartnerId)
      if (!group) {
        group = { label: template.partnerName, options: [] }
        byPartner.set(template.affiliatePartnerId, group)
      }
      group.options.push({
        value: template.id,
        label: formatTemplateFeedLabel(template),
      })
    }
    return [noneGroup, ...byPartner.values()]
  }, [templateFeeds])

  const handleFormSubmit = (data: FeedFormData) => {
    const payload: CreateFeedData = {
      name: data.name,
      cronExpression: data.cronExpression,
      timezone: data.timezone,
      useFlatXml: data.useFlatXml,
    }
    if (feed) {
      payload.isActive = data.isActive
    } else if (data.copyRulesFromFeedId) {
      payload.copyRulesFromFeedId = data.copyRulesFromFeedId
    }
    onSubmit(payload)
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl w-full max-w-lg">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            {feed ? 'Edit Feed' : 'Create New Feed'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit(handleFormSubmit)} className="p-6 space-y-5">
          {/* Feed Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Feed Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. RN Feed, PA Feed, Main Feed"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent dark:bg-gray-800 dark:text-white"
              {...register('name', { required: 'Feed name is required' })}
            />
            {errors.name && (
              <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>
            )}
          </div>

          {/* Cron Expression */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Cron Schedule
            </label>
            <input
              type="text"
              placeholder="0 5 * * *"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent dark:bg-gray-800 dark:text-white font-mono text-sm"
              {...register('cronExpression')}
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Default: <code className="font-mono">0 5 * * *</code> (5 AM UTC daily)
            </p>
          </div>

          {/* Timezone */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Timezone
            </label>
            <input
              type="text"
              placeholder="UTC"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent dark:bg-gray-800 dark:text-white"
              {...register('timezone')}
            />
          </div>

          {isCreate && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Copy rules from
              </label>
              <Select
                searchable
                searchPlaceholder="Search partners or feeds…"
                placeholder={loadingTemplates ? 'Loading feeds…' : 'None — start with empty rules'}
                value={copyRulesFromFeedId}
                groups={templateGroups}
                disabled={loadingTemplates}
                onChange={(val) => setValue('copyRulesFromFeedId', val)}
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Optional. Copies this feed’s rules onto the new feed. Schedule and XML format stay as set above.
              </p>
            </div>
          )}

          {/* Toggles */}
          <div className="flex flex-col gap-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
                {...register('useFlatXml')}
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">
                Flat XML format <span className="text-gray-500">(uncheck for legacy nested format)</span>
              </span>
            </label>

            {feed && (
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
                  {...register('isActive')}
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  Active <span className="text-gray-500">(inactive feeds are skipped by the cron)</span>
                </span>
              </label>
            )}
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {isSubmitting ? 'Saving…' : feed ? 'Save Changes' : 'Create Feed'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
