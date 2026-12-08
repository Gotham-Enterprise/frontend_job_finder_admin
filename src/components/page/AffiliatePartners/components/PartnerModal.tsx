'use client'

import React, { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { X, Copy } from 'lucide-react'
import type { AffiliatePartner, CreatePartnerData } from '@/services/api/affiliates'
import { showToast } from '@/services/utils/toast'

interface PartnerModalProps {
  isOpen: boolean
  onClose: () => void
  partner: AffiliatePartner | null
  onSubmit: (data: CreatePartnerData) => void
  isSubmitting: boolean
}

type PartnerFormData = CreatePartnerData & {
  outboundFeedEnabled?: boolean
  landingEnabled?: boolean
}

export default function PartnerModal({
  isOpen,
  onClose,
  partner,
  onSubmit,
  isSubmitting,
}: PartnerModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<PartnerFormData>()

  const landingEnabled = watch('landingEnabled')
  const landingUrl = partner?.landingUrl

  useEffect(() => {
    if (partner) {
      reset({
        name: partner.name,
        email: partner.email,
        contactPerson: partner.contactPerson || '',
        phone: partner.phone || '',
        website: partner.website || '',
        outboundFeedEnabled: partner.outboundFeedEnabled || false,
        landingEnabled: partner.landingEnabled || false,
      })
    } else {
      reset({
        name: '',
        email: '',
        contactPerson: '',
        phone: '',
        website: '',
        landingEnabled: false,
      })
    }
  }, [partner, reset])

  if (!isOpen) return null

  const handleFormSubmit = (data: PartnerFormData) => {
    const submitData = { ...data }
    if (data.logo && (data.logo as unknown as FileList).length > 0) {
      submitData.logo = (data.logo as unknown as FileList)[0]
    } else {
      delete submitData.logo
    }
    onSubmit(submitData as CreatePartnerData)
  }

  const handleCopyLandingUrl = async () => {
    if (!landingUrl) return
    try {
      await navigator.clipboard.writeText(landingUrl)
      showToast.success('Copied', 'Landing URL copied to clipboard')
    } catch {
      showToast.error('Copy Failed', 'Could not copy landing URL')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />

      <div className="relative bg-white dark:bg-gray-900 rounded-lg shadow-xl w-full max-w-3xl max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-800">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            {partner ? 'Edit Partner' : 'Create New Partner'}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Partner Name <span className="text-red-500">*</span>
              </label>
              <input
                {...register('name', { required: 'Partner name is required' })}
                type="text"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent dark:bg-gray-800 dark:text-white"
                placeholder="e.g., Adzuna"
              />
              {errors.name && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.name.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Email <span className="text-red-500">*</span>
              </label>
              <input
                {...register('email', {
                  required: 'Email is required',
                  pattern: {
                    value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                    message: 'Invalid email address',
                  },
                })}
                type="email"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent dark:bg-gray-800 dark:text-white"
                placeholder="partner@example.com"
              />
              {errors.email && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Contact Person
              </label>
              <input
                {...register('contactPerson')}
                type="text"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent dark:bg-gray-800 dark:text-white"
                placeholder="John Doe"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Contact Phone
              </label>
              <input
                {...register('phone')}
                type="tel"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent dark:bg-gray-800 dark:text-white"
                placeholder="+1 (555) 123-4567"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Website URL
              </label>
              <input
                {...register('website')}
                type="url"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent dark:bg-gray-800 dark:text-white"
                placeholder="https://www.example.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Company / Partner Logo
              </label>
              <input
                {...register('logo')}
                type="file"
                accept="image/*"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent dark:bg-gray-800 dark:text-white file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
              />
              {partner?.logoUrl && (
                <div className="mt-2">
                  <img src={partner.logoUrl} alt={`${partner.name} logo`} className="h-12 object-contain rounded border border-gray-200" />
                  <div className="mt-2 text-sm text-gray-500">
                    Current Logo:{' '}
                    <a href={partner.logoUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                      View Image
                    </a>
                  </div>
                </div>
              )}
            </div>

            {/* Outbound Feed Section */}
            <div className="pt-4 border-t border-gray-200 dark:border-gray-800">
              <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">Outbound Feeds</h4>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
                Flag this partner as a traffic-buying partner. Individual feed campaigns and rules are managed in the <strong>Feeds</strong> tab.
              </p>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  {...register('outboundFeedEnabled')}
                  className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  Outbound feed partner (traffic-buying)
                </span>
              </label>
            </div>

            {/* Landing page — track then redirect home */}
              <div className="pt-4 border-t border-gray-200 dark:border-gray-800">
                <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Landing Page</h4>

                {!partner ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Save the partner first to configure a tracking landing URL.
                  </p>
                ) : (
                  <div className="space-y-4">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        {...register('landingEnabled')}
                        className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        Landing page (track then redirect to homepage)
                      </span>
                    </label>

                    {landingEnabled && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Landing URL
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            readOnly
                            value={landingUrl || 'Will be generated after save'}
                            className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800/50 text-gray-600 dark:text-gray-400 text-sm"
                          />
                          {landingUrl && (
                            <button
                              type="button"
                              onClick={handleCopyLandingUrl}
                              className="px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                              title="Copy URL"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          Give this single URL to the partner. Visitors are tracked, then sent to the homepage.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6 pt-6 border-t border-gray-200 dark:border-gray-800">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {isSubmitting && (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                )}
                {partner ? 'Update Partner' : 'Create Partner'}
              </button>
            </div>
        </form>
      </div>
    </div>
  )
}
