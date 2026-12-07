"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Paperclip, Plus, Trash2, X as XIcon } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import Button from "@/components/ui/button/Button";
import Input from "@/components/ui/input/Input";
import Select from "@/components/form/Select";
import MultiSelect from "@/components/form/MultiSelect";
import DatePicker from "@/components/form/date-picker";
import USPhoneInput from "@/components/ui/USPhoneInput";
import { FormField } from "@/components/ui/form";
import Alert from "@/components/ui/alert/Alert";
import ProfilePhotoUpload from "@/components/ui/ProfilePhotoUpload";
import TextArea from "@/components/form/input/TextArea";
import { supervisorApi } from "@/services/api/supervisor";
import { useCitiesByState } from "@/lib/useStatesCities";
import {
  emptySupervisorBoardCertification,
  emptySupervisorLicenseEntry,
  emptySupervisorOffering,
  formDataToUpdatePayload,
  getSupervisorLicenseEntryDefaults,
  mapSupervisorDetailsToFormData,
  validateSupervisorEditForm,
  type SupervisorEditFormData,
  type SupervisorFieldErrors,
  type SupervisorLicenseEntryFormData,
} from "@/services/utils/supervisorProfileForm";
import { EditSupervisorMedicalDirectorFields } from "./EditSupervisorMedicalDirectorFields";
import { IdentityPreferencesFields } from "@/components/common/IdentityPreferencesFields";
import { emptyIdentityPreferencesForm } from "@/services/utils/identityPreferencesForm";
import {
  useUpdateSupervisor,
  useSupervisorEditFormOptions,
} from "@/services/hooks/useSupervisors";
import { useSupervisorTypesData } from "@/services/hooks/useSupervisees";
import { useStates } from "@/services/hooks/useStates";
import {
  PROFESSIONAL_CREDENTIALS_HELPER_TEXT,
  PROFESSIONAL_CREDENTIALS_MAX_LENGTH,
  SUPERVISOR_PROFILE_TEXT_MAX_LENGTH,
  SUPERVISOR_CERTIFICATIONS_DISABLED_MESSAGE,
  getSupervisorCredentialSelectOptions,
  isMedicalDirectorSupervisorType,
  isMonthlyOnlySupervisorType,
  isPreceptorSupervisorType,
  isSupervisorTypeWithoutCertifications,
  supervisorYearsOfExperienceSelectOptions,
  WEEKLY_HOURS_AVAILABLE_OPTIONS,
} from "@/constants/supervisorSignupOptions";

interface EditSupervisorModalProps {
  isOpen: boolean;
  onClose: () => void;
  supervisorId: string;
  supervisorName?: string;
  onUpdate: () => void;
}

const emptyForm = (): SupervisorEditFormData => ({
  fullName: "",
  identity: emptyIdentityPreferencesForm(),
  professionalCredentials: "",
  contactNumber: "",
  city: "",
  state: "",
  zipcode: "",
  supervisorType: "",
  occupation: "",
  specialty: "",
  degreeType: "",
  licenses: [emptySupervisorLicenseEntry()],
  yearsOfExperience: "",
  patientPopulation: [],
  certification: [],
  supervisionFormat: "",
  availability: "",
  weeklyHoursAvailable: "",
  professionalSummary: "",
  describeYourself: "",
  acceptingSupervisees: false,
  supervisionFeeType: "",
  supervisionFeeAmount: "",
  offerSupervisingPhysician: false,
  offerCollaboratingPhysician: false,
  offerings: {
    supervising: emptySupervisorOffering(),
    collaborating: emptySupervisorOffering(),
  },
  boardCertified: false,
  boardCertifications: [emptySupervisorBoardCertification()],
});

type SelectChoice = { label: string; value: string };

function choicesOnly(items: SelectChoice[]): SelectChoice[] {
  return items.filter((o) => o.value !== "");
}

export const EditSupervisorModal: React.FC<EditSupervisorModalProps> = ({
  isOpen,
  onClose,
  supervisorId,
  supervisorName,
  onUpdate,
}) => {
  const [formData, setFormData] = useState<SupervisorEditFormData>(emptyForm);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<SupervisorFieldErrors>({});
  /** Per-entry "needs review" flags for the prefilled licenses (legacy-migrated data). */
  const [licenseEntriesNeedingReview, setLicenseEntriesNeedingReview] = useState<boolean[]>([]);

  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [currentPhotoUrl, setCurrentPhotoUrl] = useState<string | null>(null);

  const [selectedLicense, setSelectedLicense] = useState<File | null>(null);
  const [currentLicenseFileName, setCurrentLicenseFileName] = useState<string | null>(null);
  const licenseInputRef = useRef<HTMLInputElement>(null);

  const { mutate: updateMutate, isPending: isSaving } = useUpdateSupervisor();
  const {
    certificateOptions,
    formatOptions,
    availabilityOptions,
    patientPopulationOptions,
    feeTypeOptions,
    isLoading: optionsLoading,
  } = useSupervisorEditFormOptions();
  const { data: supervisorTypesData = [], isLoading: supervisorTypesLoading } =
    useSupervisorTypesData();
  const { data: statesData, isLoading: statesLoading } = useStates();
  const stateAbbr = formData.state?.trim() || null;
  const { data: cities = [], isLoading: citiesLoading } = useCitiesByState(stateAbbr);

  const stateOptions = useMemo(
    () =>
      statesData?.success && statesData.data
        ? statesData.data.states.map((s) => ({ value: s.abbreviation, label: s.name }))
        : [],
    [statesData],
  );

  const cityChoices = useMemo(() => {
    const fromApi = cities.map((name) => ({ value: name, label: name }));
    if (formData.city && !fromApi.some((o) => o.value === formData.city)) {
      return choicesOnly([{ value: formData.city, label: formData.city }, ...fromApi]);
    }
    return choicesOnly(fromApi);
  }, [cities, formData.city]);

  const cityPlaceholder = useMemo(() => {
    if (!formData.state) return "Select a state first";
    if (citiesLoading) return "Loading…";
    if (cityChoices.length === 0) return "No cities available";
    return "Select city";
  }, [formData.state, citiesLoading, cityChoices.length]);

  // Medical Director and Preceptor profiles cannot switch type (dedicated
  // signup paths, own plans and markets); conversely no other profile may
  // switch INTO either from edit. The backend rejects such a change too.
  const isMedicalDirectorProfile = isMedicalDirectorSupervisorType(formData.supervisorType);
  const isPreceptorProfile = isPreceptorSupervisorType(formData.supervisorType);
  const typeLocked = isMedicalDirectorProfile || isPreceptorProfile;

  const supervisorTypeChoices = useMemo(
    () =>
      choicesOnly(
        supervisorTypesData
          .filter((t) => isMedicalDirectorProfile || !isMedicalDirectorSupervisorType(t.name))
          .filter((t) => isPreceptorProfile || !isPreceptorSupervisorType(t.name))
          .map((t) => ({ label: t.name, value: t.name })),
      ),
    [supervisorTypesData, isMedicalDirectorProfile, isPreceptorProfile],
  );

  const selectedType = useMemo(
    () => supervisorTypesData.find((t) => t.name === formData.supervisorType),
    [formData.supervisorType, supervisorTypesData],
  );

  const monthlyFeeOnly = isMonthlyOnlySupervisorType(formData.supervisorType);
  const feeTypeChoices = useMemo(() => {
    const base =
      choicesOnly(feeTypeOptions).length > 0
        ? choicesOnly(feeTypeOptions)
        : [
            { value: "HOURLY", label: "Hourly" },
            { value: "MONTHLY", label: "Monthly" },
          ];
    return monthlyFeeOnly ? base.filter((o) => o.value === "MONTHLY") : base;
  }, [feeTypeOptions, monthlyFeeOnly]);

  const occupationChoices = useMemo(
    () =>
      choicesOnly(selectedType?.occupations.map((o) => ({ label: o.name, value: o.name })) ?? []),
    [selectedType],
  );

  const occupationPlaceholder = useMemo(() => {
    if (!formData.supervisorType) return "Select a supervisor type first";
    if (occupationChoices.length === 0) return "No occupations available";
    return "Select occupation";
  }, [formData.supervisorType, occupationChoices.length]);

  const selectedOccupation = useMemo(
    () => selectedType?.occupations.find((o) => o.name === formData.occupation),
    [selectedType, formData.occupation],
  );

  const specialtyChoices = useMemo(
    () =>
      choicesOnly(
        selectedOccupation?.specialties.map((s) => ({ label: s.name, value: s.name })) ?? [],
      ),
    [selectedOccupation],
  );

  const specialtyPlaceholder = useMemo(() => {
    if (!formData.occupation) return "Select an occupation first";
    if (specialtyChoices.length === 0) return "No specialties available";
    return "Select specialty (Optional)";
  }, [formData.occupation, specialtyChoices.length]);

  const certificationsDisabled = isSupervisorTypeWithoutCertifications(formData.supervisorType);
  /** Physicians pick a single degree type; everyone else picks a license type per entry. */
  const physicianSupervisorType = certificationsDisabled;
  const certificationsPlaceholder = certificationsDisabled
    ? "Not applicable for this supervisor type"
    : "Select certifications...";

  const licenseTypeChoices = useMemo(
    () =>
      choicesOnly(
        getSupervisorCredentialSelectOptions(selectedType, selectedOccupation),
      ),
    [selectedType, selectedOccupation],
  );

  const licenseTypePlaceholder = useMemo(() => {
    if (!formData.occupation) return "Select an occupation first";
    if (licenseTypeChoices.length === 0) return "No license types available";
    return "Select license type";
  }, [formData.occupation, licenseTypeChoices.length]);

  const certMultiOptions = useMemo(
    () =>
      certificateOptions.map((o) => ({ value: o.value, text: o.label, selected: false })),
    [certificateOptions],
  );

  const patientPopMultiOptions = useMemo(
    () =>
      patientPopulationOptions.map((o) => ({ value: o.value, text: o.label, selected: false })),
    [patientPopulationOptions],
  );

  const handleClose = () => {
    setSelectedPhoto(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setCurrentPhotoUrl(null);
    setSelectedLicense(null);
    setCurrentLicenseFileName(null);
    setLoadError(null);
    setFieldErrors({});
    setLicenseEntriesNeedingReview([]);
    setFormData(emptyForm());
    onClose();
  };

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const response = await supervisorApi.getSupervisorById(supervisorId);
      if (response.success && response.data) {
        const statesList = statesData?.success ? statesData.data.states : [];
        setFormData(mapSupervisorDetailsToFormData(response.data, statesList));
        setLicenseEntriesNeedingReview(
          getSupervisorLicenseEntryDefaults(response.data).entriesNeedingReview,
        );
        setCurrentPhotoUrl(response.data.profilePhotoUrl);
        setCurrentLicenseFileName(
          response.data.supervisorProfile?.licenseFileName ?? null,
        );
      }
    } catch {
      setLoadError("Failed to load supervisor data");
    } finally {
      setIsLoading(false);
    }
  }, [supervisorId, statesData]);

  useEffect(() => {
    if (isOpen && supervisorId) loadData();
  }, [isOpen, supervisorId, loadData]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const updateField = <K extends keyof SupervisorEditFormData>(
    field: K,
    value: SupervisorEditFormData[K],
  ) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value };
      // License-type options depend on the supervisor type/occupation, so
      // per-entry license types reset when either changes.
      if (field === "supervisorType") {
        next.occupation = "";
        next.specialty = "";
        next.degreeType = "";
        next.licenses = prev.licenses.map((entry) => ({ ...entry, licenseType: "" }));
        if (isSupervisorTypeWithoutCertifications(value as string)) {
          next.certification = [];
        }
        if (isMonthlyOnlySupervisorType(value as string)) {
          next.supervisionFeeType = "MONTHLY";
        }
      }
      if (field === "occupation") {
        next.specialty = "";
        next.degreeType = "";
        next.licenses = prev.licenses.map((entry) => ({ ...entry, licenseType: "" }));
      }
      if (field === "state") next.city = "";
      return next;
    });
    setFieldErrors((prev) => {
      const keysToClear = new Set<keyof SupervisorFieldErrors>([field as keyof SupervisorFieldErrors]);
      if (field === "supervisorType" || field === "occupation") {
        keysToClear.add("degreeType");
        keysToClear.add("licenses");
        keysToClear.add("licenseEntries");
      }
      if (field === "supervisorType" && isSupervisorTypeWithoutCertifications(value as string)) {
        keysToClear.add("certification");
      }
      const next = { ...prev };
      let changed = false;
      for (const key of keysToClear) {
        if (next[key]) {
          delete next[key];
          changed = true;
        }
      }
      return changed ? (next as SupervisorFieldErrors) : prev;
    });
  };

  const updateLicenseEntry = (
    index: number,
    field: keyof SupervisorLicenseEntryFormData,
    value: string,
  ) => {
    setFormData((prev) => ({
      ...prev,
      licenses: prev.licenses.map((entry, i) =>
        i === index ? { ...entry, [field]: value } : entry,
      ),
    }));
    setFieldErrors((prev) => {
      if (!prev.licenseEntries?.[index]?.[field] && !prev.licenses) return prev;
      const licenseEntries = prev.licenseEntries?.map((entryErrors, i) => {
        if (i !== index) return entryErrors;
        const { [field]: _, ...rest } = entryErrors;
        return rest;
      });
      return { ...prev, licenses: undefined, licenseEntries };
    });
  };

  const addLicenseEntry = () => {
    setFormData((prev) => ({
      ...prev,
      licenses: [...prev.licenses, emptySupervisorLicenseEntry()],
    }));
  };

  const removeLicenseEntry = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      licenses: prev.licenses.filter((_, i) => i !== index),
    }));
    setLicenseEntriesNeedingReview((prev) => prev.filter((_, i) => i !== index));
    setFieldErrors((prev) => {
      if (!prev.licenseEntries) return prev;
      return {
        ...prev,
        licenses: undefined,
        licenseEntries: prev.licenseEntries.filter((_, i) => i !== index),
      };
    });
  };

  const handlePhotoSelect = (file: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setFieldErrors((prev) => ({
        ...prev,
        uploadProfilePhoto: "Please select a valid image file",
      }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFieldErrors((prev) => ({
        ...prev,
        uploadProfilePhoto: "File size must be less than 5MB",
      }));
      return;
    }
    setSelectedPhoto(file);
    setPreviewUrl(URL.createObjectURL(file));
    setFieldErrors((prev) => {
      const { uploadProfilePhoto: _, ...rest } = prev;
      return rest;
    });
  };

  const handleLicenseSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ["jpeg", "jpg", "png", "pdf", "doc", "docx"];
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!allowed.includes(ext)) {
      setFieldErrors((prev) => ({
        ...prev,
        uploadLicense: "Allowed types: JPEG, PNG, PDF, DOC, DOCX",
      }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFieldErrors((prev) => ({
        ...prev,
        uploadLicense: "File size must be less than 5MB",
      }));
      return;
    }
    setSelectedLicense(file);
    setFieldErrors((prev) => {
      const { uploadLicense: _, ...rest } = prev;
      return rest;
    });
  };

  const saveChanges = () => {
    const errors = validateSupervisorEditForm(formData);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});

    const payload = formDataToUpdatePayload(
      formData,
      selectedPhoto ?? undefined,
      selectedLicense ?? undefined,
    );
    updateMutate(
      { id: supervisorId, payload },
      {
        onSuccess: () => {
          onUpdate();
          handleClose();
        },
      },
    );
  };

  const optionsStillLoading = optionsLoading || supervisorTypesLoading;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      isFullscreen={false}
      className="max-w-3xl w-full rounded-lg shadow-xl max-h-[90vh] overflow-hidden"
    >
      <div className="flex flex-col max-h-[90vh]">
        <div className="p-6 pb-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Edit Supervisor</h2>
          {supervisorName && (
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{supervisorName}</p>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loadError && (
            <div className="mb-4">
              <Alert variant="error" title="Unable to load supervisor" message={loadError} />
            </div>
          )}

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-brand-500" />
              <span className="ml-2 text-gray-600 dark:text-gray-400">Loading...</span>
            </div>
          ) : (
            <div className="space-y-8">
              {/* Profile photo */}
              <FormField label="Profile Photo" error={fieldErrors.uploadProfilePhoto}>
                <ProfilePhotoUpload
                  displayUrl={previewUrl || currentPhotoUrl}
                  displayName={formData.fullName || supervisorName || "Supervisor"}
                  hasPendingUpload={Boolean(selectedPhoto)}
                  onFileSelect={handlePhotoSelect}
                  disabled={isSaving}
                />
              </FormField>

              {/* Personal information */}
              <section className="space-y-4">
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                  Personal information
                </h3>
                <div className="grid grid-cols-1 gap-4">
                  <FormField label="Full Name" required error={fieldErrors.fullName}>
                    <Input
                      value={formData.fullName}
                      onChange={(e) => updateField("fullName", e.target.value)}
                      placeholder="Enter full name"
                      error={!!fieldErrors.fullName}
                    />
                  </FormField>
                  <FormField
                    label="Professional Credentials"
                    error={fieldErrors.professionalCredentials}
                  >
                    <Input
                      value={formData.professionalCredentials}
                      onChange={(e) => updateField("professionalCredentials", e.target.value)}
                      placeholder="Ph.D., NCC, LPC-S (AL)"
                      maxLength={PROFESSIONAL_CREDENTIALS_MAX_LENGTH}
                      error={!!fieldErrors.professionalCredentials}
                    />
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {PROFESSIONAL_CREDENTIALS_HELPER_TEXT}
                    </p>
                  </FormField>
                  <FormField label="Contact Number" required error={fieldErrors.contactNumber}>
                    <USPhoneInput
                      value={formData.contactNumber}
                      onChange={(v) => updateField("contactNumber", v)}
                      disabled={isSaving}
                      error={!!fieldErrors.contactNumber}
                    />
                  </FormField>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_1fr_120px]">
                  <FormField
                    key={formData.state || "no-state"}
                    label="City"
                    required
                    error={fieldErrors.city}
                  >
                    <Select
                      value={formData.city}
                      onChange={(v) => updateField("city", v)}
                      options={cityChoices}
                      placeholder={cityPlaceholder}
                      disabled={!formData.state || citiesLoading}
                    />
                  </FormField>
                  <FormField label="State" required error={fieldErrors.state}>
                    <Select
                      value={formData.state}
                      onChange={(v) => updateField("state", v)}
                      options={choicesOnly(stateOptions)}
                      placeholder={statesLoading ? "Loading…" : "Select state"}
                      disabled={statesLoading}
                    />
                  </FormField>
                  <FormField label="Zip Code" required error={fieldErrors.zipcode}>
                    <Input
                      value={formData.zipcode}
                      onChange={(e) => updateField("zipcode", e.target.value)}
                      placeholder="ZIP"
                      error={!!fieldErrors.zipcode}
                    />
                  </FormField>
                </div>
              </section>

              {/* Pronouns / gender identity / languages + public-visibility flags */}
              <IdentityPreferencesFields
                value={formData.identity}
                onChange={(identity) => updateField("identity", identity)}
                errors={fieldErrors.identity}
                disabled={isSaving}
              />

              {/* Professional Info & Licensure */}
              <section className="space-y-4">
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                  Professional Info & Licensure
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField
                    className="sm:col-span-2"
                    label="Supervisor Type"
                    required
                    error={fieldErrors.supervisorType}
                  >
                    <Select
                      value={formData.supervisorType}
                      onChange={(v) => updateField("supervisorType", v)}
                      options={supervisorTypeChoices}
                      placeholder={supervisorTypesLoading ? "Loading…" : "Select supervisor type"}
                      disabled={typeLocked}
                    />
                    {typeLocked ? (
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        The supervisor type cannot be changed for{" "}
                        {isMedicalDirectorProfile ? "Medical Directors" : "Preceptors"}.
                      </p>
                    ) : null}
                  </FormField>
                  <FormField label="Occupation" required error={fieldErrors.occupation}>
                    <Select
                      value={formData.occupation}
                      onChange={(v) => updateField("occupation", v)}
                      options={occupationChoices}
                      placeholder={occupationPlaceholder}
                      disabled={!formData.supervisorType}
                    />
                  </FormField>
                  <FormField label="Specialty">
                    <Select
                      value={formData.specialty}
                      onChange={(v) => updateField("specialty", v)}
                      options={specialtyChoices}
                      placeholder={specialtyPlaceholder}
                      disabled={!formData.occupation}
                    />
                  </FormField>
                  {physicianSupervisorType ? (
                    <FormField label="Degree Type" required error={fieldErrors.degreeType}>
                      <Select
                        value={formData.degreeType}
                        onChange={(v) => updateField("degreeType", v)}
                        options={licenseTypeChoices}
                        placeholder="Select degree type"
                      />
                    </FormField>
                  ) : null}
                  <FormField label="Years of Experience" error={fieldErrors.yearsOfExperience}>
                    <Select
                      value={formData.yearsOfExperience}
                      onChange={(v) => updateField("yearsOfExperience", v)}
                      options={choicesOnly(supervisorYearsOfExperienceSelectOptions)}
                      placeholder={optionsStillLoading ? "Loading…" : "Select experience"}
                    />
                  </FormField>
                </div>

                {/* Licenses — one entry per license, each tied to its own state */}
                <FormField label="Licenses" error={fieldErrors.licenses}>
                  <div className="space-y-4">
                    {formData.licenses.map((entry, index) => {
                      const entryErrors = fieldErrors.licenseEntries?.[index] ?? {};
                      return (
                        <div
                          key={index}
                          className="space-y-4 rounded-lg border border-gray-200 dark:border-gray-700 p-4"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                License {index + 1}
                              </p>
                              {licenseEntriesNeedingReview[index] ? (
                                <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                                  Awaiting supervisor confirmation
                                </span>
                              ) : null}
                            </div>
                            {formData.licenses.length > 1 ? (
                              <button
                                type="button"
                                onClick={() => removeLicenseEntry(index)}
                                disabled={isSaving}
                                className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400"
                                aria-label={`Remove license ${index + 1}`}
                              >
                                <Trash2 className="h-4 w-4" />
                                Remove
                              </button>
                            ) : null}
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {!physicianSupervisorType ? (
                              <FormField
                                label="License Type"
                                required
                                error={entryErrors.licenseType}
                              >
                                <Select
                                  value={entry.licenseType}
                                  onChange={(v) => updateLicenseEntry(index, "licenseType", v)}
                                  options={licenseTypeChoices}
                                  placeholder={licenseTypePlaceholder}
                                  disabled={!formData.occupation}
                                />
                              </FormField>
                            ) : null}
                            <FormField
                              label="State of Licensure"
                              required
                              error={entryErrors.state}
                            >
                              <Select
                                value={entry.state}
                                onChange={(v) => updateLicenseEntry(index, "state", v)}
                                options={choicesOnly(stateOptions)}
                                placeholder={statesLoading ? "Loading…" : "Select state"}
                                disabled={statesLoading}
                              />
                            </FormField>
                            <FormField
                              label="License Number"
                              required
                              error={entryErrors.licenseNumber}
                            >
                              <Input
                                value={entry.licenseNumber}
                                onChange={(e) =>
                                  updateLicenseEntry(index, "licenseNumber", e.target.value)
                                }
                                placeholder="Enter license number"
                                error={!!entryErrors.licenseNumber}
                              />
                            </FormField>
                            <FormField
                              label="License Expiration Date"
                              required
                              error={entryErrors.licenseExpiration}
                            >
                              <DatePicker
                                key={`license-expiration-${supervisorId}-${index}-${entry.licenseExpiration || "empty"}`}
                                id={`supervisor-license-expiration-${supervisorId}-${index}`}
                                placeholder="Select expiration date"
                                defaultDate={entry.licenseExpiration || undefined}
                                onChange={(_selectedDates, dateStr) =>
                                  updateLicenseEntry(index, "licenseExpiration", dateStr)
                                }
                              />
                            </FormField>
                          </div>
                        </div>
                      );
                    })}
                    <button
                      type="button"
                      onClick={addLicenseEntry}
                      disabled={isSaving}
                      className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Plus className="h-4 w-4" />
                      Add another license
                    </button>
                  </div>
                </FormField>

                {/* License document upload */}
                <FormField label="License Document" error={fieldErrors.uploadLicense}>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => licenseInputRef.current?.click()}
                      disabled={isSaving}
                      className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Paperclip className="h-4 w-4 shrink-0" />
                      {selectedLicense ? "Change file" : "Upload file"}
                    </button>
                    {selectedLicense ? (
                      <div className="flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-300 min-w-0">
                        <span className="truncate max-w-[200px]">{selectedLicense.name}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedLicense(null);
                            if (licenseInputRef.current) licenseInputRef.current.value = "";
                          }}
                          className="shrink-0 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                        >
                          <XIcon className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : currentLicenseFileName ? (
                      <span className="text-sm text-gray-500 dark:text-gray-400 truncate max-w-[200px]">
                        Current: {currentLicenseFileName}
                      </span>
                    ) : null}
                    <input
                      ref={licenseInputRef}
                      type="file"
                      accept=".jpeg,.jpg,.png,.pdf,.doc,.docx"
                      onChange={handleLicenseSelect}
                      className="sr-only"
                    />
                  </div>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    JPEG, PNG, PDF, DOC, DOCX · max 5 MB
                  </p>
                </FormField>
                {/* Medical Directors use the dedicated Board Certification section instead. */}
                {!isMedicalDirectorProfile ? (
                  <FormField label="Certifications" error={fieldErrors.certification}>
                    <div title={certificationsDisabled ? SUPERVISOR_CERTIFICATIONS_DISABLED_MESSAGE : undefined}>
                      <MultiSelect
                        label=""
                        options={certMultiOptions}
                        value={formData.certification}
                        onChange={(selected) => updateField("certification", selected)}
                        placeholder={certificationsPlaceholder}
                        disabled={certificationsDisabled || isSaving}
                      />
                    </div>
                    {certificationsDisabled ? (
                      <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                        {SUPERVISOR_CERTIFICATIONS_DISABLED_MESSAGE}
                      </p>
                    ) : null}
                  </FormField>
                ) : null}
                <FormField label="About" required error={fieldErrors.describeYourself}>
                  <TextArea
                    value={formData.describeYourself}
                    onChange={(v) => updateField("describeYourself", v)}
                    rows={4}
                    placeholder="Describe yourself as a supervisor…"
                    maxLength={SUPERVISOR_PROFILE_TEXT_MAX_LENGTH}
                    error={!!fieldErrors.describeYourself}
                  />
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {formData.describeYourself.length}/{SUPERVISOR_PROFILE_TEXT_MAX_LENGTH} characters
                  </p>
                </FormField>
                <FormField
                  label="Professional Summary"
                  required
                  error={fieldErrors.professionalSummary}
                >
                  <TextArea
                    value={formData.professionalSummary}
                    onChange={(v) => updateField("professionalSummary", v)}
                    rows={4}
                    placeholder="Summarize professional background and expertise…"
                    maxLength={SUPERVISOR_PROFILE_TEXT_MAX_LENGTH}
                    error={!!fieldErrors.professionalSummary}
                  />
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {formData.professionalSummary.length}/{SUPERVISOR_PROFILE_TEXT_MAX_LENGTH}{" "}
                    characters
                  </p>
                </FormField>
              </section>

              {/* Medical Director extras: board certification + secondary offerings */}
              {isMedicalDirectorProfile ? (
                <EditSupervisorMedicalDirectorFields
                  formData={formData}
                  setFormData={setFormData}
                  fieldErrors={fieldErrors}
                  setFieldErrors={setFieldErrors}
                  supervisorTypesData={supervisorTypesData}
                  stateOptions={choicesOnly(stateOptions)}
                  statesLoading={statesLoading}
                  isSaving={isSaving}
                  supervisorId={supervisorId}
                />
              ) : null}

              {/* Supervision preferences */}
              <section className="space-y-4">
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                  Supervision preferences
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="Supervision Format" error={fieldErrors.supervisionFormat}>
                    <Select
                      value={formData.supervisionFormat}
                      onChange={(v) => updateField("supervisionFormat", v)}
                      options={choicesOnly(formatOptions)}
                      placeholder={optionsStillLoading ? "Loading…" : "Select format"}
                    />
                  </FormField>
                  <FormField label="Availability" error={fieldErrors.availability}>
                    <Select
                      value={formData.availability}
                      onChange={(v) => updateField("availability", v)}
                      options={choicesOnly(availabilityOptions)}
                      placeholder={optionsStillLoading ? "Loading…" : "Select availability"}
                    />
                  </FormField>
                  {/* Medical Directors don't track weekly hours. */}
                  {!isMedicalDirectorProfile && (
                    <FormField label="Hours Available Weekly" error={fieldErrors.weeklyHoursAvailable}>
                      <Select
                        value={formData.weeklyHoursAvailable}
                        onChange={(v) => updateField("weeklyHoursAvailable", v)}
                        options={WEEKLY_HOURS_AVAILABLE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
                        placeholder="Select hours"
                      />
                    </FormField>
                  )}
                  <FormField label="Accepting Supervisees" error={fieldErrors.acceptingSupervisees}>
                    <Select
                      value={formData.acceptingSupervisees ? "true" : "false"}
                      onChange={(v) => updateField("acceptingSupervisees", v === "true")}
                      options={[
                        { value: "true", label: "Yes" },
                        { value: "false", label: "No" },
                      ]}
                      placeholder="Select"
                    />
                  </FormField>
                </div>
                {/* Clinical-supervision field — a plain Medical Director (no
                    physician offerings) has no patient population. */}
                {(!isMedicalDirectorProfile ||
                  formData.offerSupervisingPhysician ||
                  formData.offerCollaboratingPhysician) && (
                  <FormField label="Patient Population" error={fieldErrors.patientPopulation}>
                    <MultiSelect
                      label=""
                      options={patientPopMultiOptions}
                      value={formData.patientPopulation}
                      onChange={(selected) => updateField("patientPopulation", selected)}
                      placeholder="Select patient populations..."
                    />
                  </FormField>
                )}
              </section>

              {/* Fee */}
              <section className="space-y-4">
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                  Supervision fee
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="Fee Type" error={fieldErrors.supervisionFeeType}>
                    <Select
                      value={formData.supervisionFeeType}
                      onChange={(v) => updateField("supervisionFeeType", v)}
                      options={feeTypeChoices}
                      placeholder="Select fee type"
                    />
                  </FormField>
                  <FormField label="Fee Amount ($)" error={fieldErrors.supervisionFeeAmount}>
                    <Input
                      type="number"
                      min={0}
                      value={formData.supervisionFeeAmount}
                      onChange={(e) => updateField("supervisionFeeAmount", e.target.value)}
                      placeholder="0"
                      error={!!fieldErrors.supervisionFeeAmount}
                    />
                  </FormField>
                </div>
              </section>
            </div>
          )}
        </div>

        <div className="p-6 pt-4 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
          <Button variant="outline" onClick={handleClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={saveChanges} disabled={isLoading || isSaving}>
            {isSaving ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default EditSupervisorModal;
