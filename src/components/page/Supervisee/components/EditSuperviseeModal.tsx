"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Modal } from "@/components/ui/modal";
import Button from "@/components/ui/button/Button";
import Input from "@/components/ui/input/Input";
import Select from "@/components/form/Select";
import MultiSelect from "@/components/form/MultiSelect";
import USPhoneInput from "@/components/ui/USPhoneInput";
import { FormField } from "@/components/ui/form";
import Alert from "@/components/ui/alert/Alert";
import ProfilePhotoUpload from "@/components/ui/ProfilePhotoUpload";
import TextArea from "@/components/form/input/TextArea";
import { superviseeApi } from "@/services/api/supervisee";
import { useCitiesByState } from "@/lib/useStatesCities";
import {
  formDataToUpdatePayload,
  isPrecepteeForm,
  mapSuperviseeDetailsToFormData,
  PRECEPTEE_CLINICAL_HOURS_MAX,
  PRECEPTEE_TEXT_MAX_LENGTH,
  SUPERVISEE_IDEAL_SUPERVISOR_MAX_LENGTH,
  validateSuperviseeEditForm,
  type SuperviseeEditFormData,
  type SuperviseeFieldErrors,
} from "@/services/utils/superviseeProfileForm";
import {
  useUpdateSupervisee,
  useSuperviseeFormOptions,
  useSupervisorTypesData,
  useSpecialtiesByOccupation,
} from "@/services/hooks/useSupervisees";
import {
  filterSuperviseeOccupationChoices,
  getEligiblePreceptorOccupations,
  isOccupationPairingAllowed,
  getEligibleSupervisorTypes,
  groupSuperviseeOccupationChoices,
  isMedicalDirectorType,
  isPrecepteeOccupation,
  isSupervisorTypeEligibleForSupervisee,
  supervisionTypeDisplayLabel,
} from "@/services/utils/superviseeEligibility";
import { useStates } from "@/services/hooks/useStates";
import { IdentityPreferencesFields } from "@/components/common/IdentityPreferencesFields";
import { emptyIdentityPreferencesForm } from "@/services/utils/identityPreferencesForm";
import { useOccupationsWithSpecialties } from "@/services/hooks/useJobCreation";

interface EditSuperviseeModalProps {
  isOpen: boolean;
  onClose: () => void;
  superviseeId: string;
  superviseeName?: string;
  onUpdate: () => void;
}

const CREDENTIAL_TITLE_LABEL = "Credential or License Type";
const CREDENTIAL_TITLE_PLACEHOLDER = "e.g. AMFT, LPC-Associate, ACSW, PA";

const emptyForm = (): SuperviseeEditFormData => ({
  fullName: "",
  identity: emptyIdentityPreferencesForm(),
  contactNumber: "",
  city: "",
  state: "",
  zipcode: "",
  occupation: "",
  specialty: "",
  title: "",
  licensureState: "",
  stateOfLicensure: [],
  typeOfSupervisorNeeded: "",
  needsMedicalDirector: false,
  superviseeOccupation: "",
  superviseeSpecialty: "",
  howSoonLooking: "",
  lookingDate: "",
  preferredFormat: "",
  availability: "",
  idealSupervisor: "",
  budgetRangeType: "",
  budgetRangeStart: "",
  budgetRangeEnd: "",
  mdPreferredOccupation: "",
  mdPreferredSpecialty: "",
  mdHowSoonLooking: "",
  mdLookingDate: "",
  mdMonthlyBudget: "",
  mdIdealDescription: "",
  introduction: "",
  schoolName: "",
  degreeProgram: "",
  expectedGraduation: "",
  clinicalHoursRequired: "",
  rotationStartDate: "",
  rotationEndDate: "",
});

type SelectChoice = { label: string; value: string };

function choicesOnly(items: SelectChoice[]): SelectChoice[] {
  return items.filter((o) => o.value !== "");
}

export const EditSuperviseeModal: React.FC<EditSuperviseeModalProps> = ({
  isOpen,
  onClose,
  superviseeId,
  superviseeName,
  onUpdate,
}) => {
  const [formData, setFormData] = useState<SuperviseeEditFormData>(emptyForm);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<SuperviseeFieldErrors>({});
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [currentPhotoUrl, setCurrentPhotoUrl] = useState<string | null>(null);

  const { mutate: updateMutate, isPending: isSaving } = useUpdateSupervisee();
  const { formatOptions, howSoonOptions, availabilityOptions, budgetTypeOptions, isLoading: optionsLoading } =
    useSuperviseeFormOptions();
  const { data: supervisorTypesData = [], isLoading: supervisorTypesLoading } =
    useSupervisorTypesData();
  const { data: statesData, isLoading: statesLoading } = useStates();
  const stateAbbr = formData.state?.trim() || null;
  const { data: cities = [], isLoading: citiesLoading } = useCitiesByState(stateAbbr);
  const { data: occupationsData } = useOccupationsWithSpecialties({ includeAll: true });
  const { data: profileSpecialtyOptions = [], isLoading: profileSpecialtiesLoading } =
    useSpecialtiesByOccupation(formData.occupation);

  const stateOptions = useMemo(
    () =>
      statesData?.success && statesData.data
        ? statesData.data.states.map((s) => ({ value: s.abbreviation, label: s.name }))
        : [],
    [statesData],
  );

  const stateMultiOptions = useMemo(
    () => stateOptions.map((s) => ({ value: s.value, text: s.label, selected: false })),
    [stateOptions],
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

  const profileOccupationChoices = useMemo(
    () =>
      choicesOnly(
        occupationsData?.success && occupationsData.data
          ? occupationsData.data.map((o) => ({ value: o.id.toString(), label: o.name }))
          : [],
      ),
    [occupationsData],
  );

  // Only supervisee-eligible occupations can be picked; a legacy occupation saved
  // before this rule is kept in the list so the stored value still renders.
  // (`profileOccupationChoices` stays unfiltered for occupation-name lookups.)
  const superviseeOccupationChoices = useMemo(
    () =>
      filterSuperviseeOccupationChoices(
        profileOccupationChoices,
        (o) => o.value === formData.occupation,
      ),
    [profileOccupationChoices, formData.occupation],
  );

  // Medical (NP/PA) on top, Mental Health below; a kept legacy occupation lands in "Other".
  const superviseeOccupationGroups = useMemo(
    () => groupSuperviseeOccupationChoices(superviseeOccupationChoices),
    [superviseeOccupationChoices],
  );

  const profileSpecialtyChoices = useMemo(
    () => choicesOnly(formData.occupation ? profileSpecialtyOptions : []),
    [formData.occupation, profileSpecialtyOptions],
  );

  const profileSpecialtyPlaceholder = useMemo(() => {
    if (!formData.occupation) return "Select an occupation first";
    if (profileSpecialtiesLoading) return "Loading…";
    if (profileSpecialtyOptions.length === 0) return "No specialties available";
    return "Select specialty (Optional)";
  }, [formData.occupation, profileSpecialtiesLoading, profileSpecialtyOptions.length]);

  // Eligibility for the supervision type is driven solely by the supervisee's own
  // occupation. Mirrors the signup flow; the backend enforces the same rules on save.
  const eligibilityOccupationName = useMemo(
    () => profileOccupationChoices.find((o) => o.value === formData.occupation)?.label ?? "",
    [profileOccupationChoices, formData.occupation],
  );
  const eligibilityComplete = formData.occupation.trim().length > 0;

  // Medical Director is excluded from the dropdown — it is requested via the
  // checkbox below instead, since it can combine with any type (or stand alone).
  const supervisorTypeChoices = useMemo(
    () =>
      choicesOnly(
        getEligibleSupervisorTypes(supervisorTypesData, eligibilityOccupationName)
          .filter((t) => !isMedicalDirectorType(t))
          .map((t) => ({
            // Same supervisee-facing label as the find-supervisor app; the
            // stored value stays the backend type name.
            label: supervisionTypeDisplayLabel(t.name),
            value: t.name,
          })),
      ),
    [supervisorTypesData, eligibilityOccupationName],
  );

  // Students (preceptees) may only request preceptor occupations their
  // discipline can rotate with (occupation matrix); the backend enforces the
  // same rule on save.
  const isPreceptee = isPrecepteeForm(formData);
  const isStudentOccupation = isPrecepteeOccupation(eligibilityOccupationName);

  const supervisionOccupationChoices = useMemo(() => {
    if (!formData.typeOfSupervisorNeeded) return [];
    const selectedType = supervisorTypesData.find(
      (t) => t.name === formData.typeOfSupervisorNeeded,
    );
    // Occupation pairing: a BCaBA / RBT may only request a BCBA (and nobody else
    // may), a psychology supervisee only a Psychologist; the backend enforces
    // the same rule on save.
    const all = (selectedType?.occupations ?? [])
      .filter((o) =>
        isOccupationPairingAllowed({
          supervisorType: formData.typeOfSupervisorNeeded,
          supervisorOccupation: o.name,
          superviseeOccupation: eligibilityOccupationName,
        }),
      )
      .map((o) => ({ label: o.name, value: o.name }));
    if (isPreceptee) {
      const allowed = new Set(
        getEligiblePreceptorOccupations(eligibilityOccupationName).map((n) => n.toLowerCase()),
      );
      if (allowed.size > 0) {
        return choicesOnly(all.filter((o) => allowed.has(o.value.toLowerCase())));
      }
    }
    return choicesOnly(all);
  }, [formData.typeOfSupervisorNeeded, supervisorTypesData, isPreceptee, eligibilityOccupationName]);

  const supervisionOccupationPlaceholder = useMemo(() => {
    if (!formData.typeOfSupervisorNeeded) return "Select a type of supervision first";
    if (supervisionOccupationChoices.length === 0) return "No occupations available";
    return "Select occupation";
  }, [formData.typeOfSupervisorNeeded, supervisionOccupationChoices.length]);

  const supervisionSpecialtyChoices = useMemo(() => {
    if (!formData.typeOfSupervisorNeeded || !formData.superviseeOccupation) return [];
    const selectedType = supervisorTypesData.find(
      (t) => t.name === formData.typeOfSupervisorNeeded,
    );
    const selectedOccupation = selectedType?.occupations.find(
      (o) => o.name === formData.superviseeOccupation,
    );
    return choicesOnly(
      selectedOccupation?.specialties.map((s) => ({ label: s.name, value: s.name })) ?? [],
    );
  }, [
    formData.typeOfSupervisorNeeded,
    formData.superviseeOccupation,
    supervisorTypesData,
  ]);

  const supervisionSpecialtyPlaceholder = useMemo(() => {
    if (!formData.superviseeOccupation) return "Select an occupation first";
    if (supervisionSpecialtyChoices.length === 0) return "No specialties available";
    return "Select specialty";
  }, [formData.superviseeOccupation, supervisionSpecialtyChoices.length]);

  // Medical Director hierarchy — feeds the optional MD preference selects.
  const medicalDirectorType = useMemo(
    () => supervisorTypesData.find((t) => isMedicalDirectorType(t)),
    [supervisorTypesData],
  );
  const mdOccupationChoices = useMemo(
    () =>
      choicesOnly(
        medicalDirectorType?.occupations.map((o) => ({ label: o.name, value: o.name })) ?? [],
      ),
    [medicalDirectorType],
  );
  const mdSpecialtyChoices = useMemo(() => {
    if (!formData.mdPreferredOccupation) return [];
    const selectedOccupation = medicalDirectorType?.occupations.find(
      (o) => o.name === formData.mdPreferredOccupation,
    );
    return choicesOnly(
      selectedOccupation?.specialties.map((sp) => ({ label: sp.name, value: sp.name })) ?? [],
    );
  }, [medicalDirectorType, formData.mdPreferredOccupation]);

  const handleClose = () => {
    setSelectedFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setCurrentPhotoUrl(null);
    setLoadError(null);
    setFieldErrors({});
    setFormData(emptyForm());
    onClose();
  };

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const response = await superviseeApi.getSuperviseeById(superviseeId);
      if (response.success && response.data) {
        const statesList = statesData?.success ? statesData.data.states : [];
        setFormData(mapSuperviseeDetailsToFormData(response.data, statesList));
        setCurrentPhotoUrl(response.data.profilePhotoUrl);
      }
    } catch {
      setLoadError("Failed to load supervisee data");
    } finally {
      setIsLoading(false);
    }
  }, [superviseeId, statesData]);

  useEffect(() => {
    if (isOpen && superviseeId) loadData();
  }, [isOpen, superviseeId, loadData]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const updateField = <K extends keyof SuperviseeEditFormData>(
    field: K,
    value: SuperviseeEditFormData[K],
  ) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "occupation") next.specialty = "";
      if (field === "typeOfSupervisorNeeded") {
        next.superviseeOccupation = "";
        next.superviseeSpecialty = "";
        // A student may not combine the Preceptor need with a Medical Director.
        if (isPrecepteeForm(next)) next.needsMedicalDirector = false;
      }
      if (field === "superviseeOccupation") next.superviseeSpecialty = "";
      if (field === "state") next.city = "";
      // Changing the occupation can make the selected supervision type
      // ineligible — clear it (and its dependents) so it can't be saved.
      if (field === "occupation" && next.typeOfSupervisorNeeded) {
        const selectedType = supervisorTypesData.find(
          (t) => t.name === next.typeOfSupervisorNeeded,
        );
        const occupationName =
          profileOccupationChoices.find((o) => o.value === next.occupation)?.label ?? "";
        if (
          selectedType &&
          !isSupervisorTypeEligibleForSupervisee(selectedType, occupationName)
        ) {
          next.typeOfSupervisorNeeded = "";
          next.superviseeOccupation = "";
          next.superviseeSpecialty = "";
        } else if (
          next.superviseeOccupation &&
          !isOccupationPairingAllowed({
            supervisorType: next.typeOfSupervisorNeeded,
            supervisorOccupation: next.superviseeOccupation,
            superviseeOccupation: occupationName,
          })
        ) {
          // Type still fits, but not the desired supervisor occupation (e.g.
          // LCSW after switching to Psychologist Intern).
          next.superviseeOccupation = "";
          next.superviseeSpecialty = "";
        }
      }
      // Switching to a student occupation drops the MD checkbox (students may
      // only request a Preceptor).
      if (field === "occupation") {
        const occupationName =
          profileOccupationChoices.find((o) => o.value === next.occupation)?.label ?? "";
        if (isPrecepteeOccupation(occupationName)) next.needsMedicalDirector = false;
      }
      return next;
    });
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const { [field]: _, ...rest } = prev;
      return rest;
    });
  };

  const handleFileSelect = (file: File) => {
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
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setFieldErrors((prev) => {
      if (!prev.uploadProfilePhoto) return prev;
      const { uploadProfilePhoto: _, ...rest } = prev;
      return rest;
    });
  };

  const saveChanges = () => {
    const errors = validateSuperviseeEditForm(formData);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});

    const payload = formDataToUpdatePayload(formData, selectedFile ?? undefined);
    updateMutate(
      { id: superviseeId, payload },
      {
        onSuccess: () => {
          onUpdate();
          handleClose();
        },
      },
    );
  };

  const isCustomDate = formData.howSoonLooking === "CUSTOM_DATE";
  const isMdCustomDate = formData.mdHowSoonLooking === "CUSTOM_DATE";
  // MD-only profile: the supervision-only preference fields are hidden and skipped.
  const isMdOnly = formData.needsMedicalDirector && !formData.typeOfSupervisorNeeded;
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
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Edit Supervisee</h2>
          {superviseeName && (
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{superviseeName}</p>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loadError && (
            <div className="mb-4">
              <Alert variant="error" title="Unable to load supervisee" message={loadError} />
            </div>
          )}

          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-brand-500" />
              <span className="ml-2 text-gray-600 dark:text-gray-400">Loading...</span>
            </div>
          ) : (
            <div className="space-y-8">
              <FormField label="Profile Photo" error={fieldErrors.uploadProfilePhoto}>
                <ProfilePhotoUpload
                  displayUrl={previewUrl || currentPhotoUrl}
                  displayName={formData.fullName || superviseeName || "Supervisee"}
                  hasPendingUpload={Boolean(selectedFile)}
                  onFileSelect={handleFileSelect}
                  disabled={isSaving}
                />
              </FormField>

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

              <section className="space-y-4">
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                  Occupation & licensure
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 -mt-2">
                  The supervisee&apos;s own profession (stored on their account).
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField label="Occupation" required error={fieldErrors.occupation}>
                    <Select
                      value={formData.occupation}
                      onChange={(v) => updateField("occupation", v)}
                      groups={superviseeOccupationGroups}
                      searchable
                      placeholder="Select occupation"
                    />
                  </FormField>
                  <FormField label="Specialty">
                    <Select
                      value={formData.specialty}
                      onChange={(v) => updateField("specialty", v)}
                      options={profileSpecialtyChoices}
                      placeholder={profileSpecialtyPlaceholder}
                    />
                  </FormField>
                  {/* Students (Preceptor need) hold no credential yet — the program
                      fields below take the place of title + state of licensure. */}
                  {isPreceptee ? null : (
                    <>
                      <FormField label={CREDENTIAL_TITLE_LABEL} required error={fieldErrors.title}>
                        <Input
                          value={formData.title}
                          onChange={(e) => updateField("title", e.target.value)}
                          placeholder={CREDENTIAL_TITLE_PLACEHOLDER}
                          error={!!fieldErrors.title}
                        />
                      </FormField>
                      {/* State tied to the credential (e.g. "AMFT (TX)") — matches signup */}
                      <FormField label="State of Licensure" required error={fieldErrors.licensureState}>
                        <Select
                          value={formData.licensureState}
                          onChange={(v) => updateField("licensureState", v)}
                          options={choicesOnly(stateOptions)}
                          placeholder={statesLoading ? "Loading…" : "Select state"}
                          disabled={statesLoading}
                        />
                      </FormField>
                    </>
                  )}
                </div>
              </section>

              {isPreceptee ? (
                <section className="space-y-4">
                  <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Program &amp; rotation (preceptee)
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 -mt-2">
                    The student&apos;s degree program and the clinical hours it requires.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField label="School" required error={fieldErrors.schoolName}>
                      <Input
                        value={formData.schoolName}
                        onChange={(e) => updateField("schoolName", e.target.value)}
                        placeholder="e.g. University of Texas at Austin"
                        maxLength={PRECEPTEE_TEXT_MAX_LENGTH}
                        error={!!fieldErrors.schoolName}
                      />
                    </FormField>
                    <FormField label="Degree Program" required error={fieldErrors.degreeProgram}>
                      <Input
                        value={formData.degreeProgram}
                        onChange={(e) => updateField("degreeProgram", e.target.value)}
                        placeholder="e.g. MSN – Family Nurse Practitioner"
                        maxLength={PRECEPTEE_TEXT_MAX_LENGTH}
                        error={!!fieldErrors.degreeProgram}
                      />
                    </FormField>
                    <FormField
                      label="Expected Graduation"
                      required
                      error={fieldErrors.expectedGraduation}
                    >
                      <Input
                        type="date"
                        value={formData.expectedGraduation}
                        onChange={(e) => updateField("expectedGraduation", e.target.value)}
                        error={!!fieldErrors.expectedGraduation}
                      />
                    </FormField>
                    <FormField
                      label="Clinical Hours Required"
                      required
                      error={fieldErrors.clinicalHoursRequired}
                    >
                      <Input
                        type="number"
                        min={1}
                        max={PRECEPTEE_CLINICAL_HOURS_MAX}
                        value={formData.clinicalHoursRequired}
                        onChange={(e) => updateField("clinicalHoursRequired", e.target.value)}
                        error={!!fieldErrors.clinicalHoursRequired}
                      />
                    </FormField>
                    <FormField label="Rotation Start Date" error={fieldErrors.rotationStartDate}>
                      <Input
                        type="date"
                        value={formData.rotationStartDate}
                        onChange={(e) => updateField("rotationStartDate", e.target.value)}
                        error={!!fieldErrors.rotationStartDate}
                      />
                    </FormField>
                    <FormField label="Rotation End Date" error={fieldErrors.rotationEndDate}>
                      <Input
                        type="date"
                        value={formData.rotationEndDate}
                        min={formData.rotationStartDate || undefined}
                        onChange={(e) => updateField("rotationEndDate", e.target.value)}
                        error={!!fieldErrors.rotationEndDate}
                      />
                    </FormField>
                  </div>
                </section>
              ) : null}

              <section className="space-y-4">
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                  Supervision needs
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 -mt-2">
                  What kind of supervisor they are looking for (same options as signup).
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField
                    className="sm:col-span-2"
                    label="Type of Supervision Needed"
                    required={!formData.needsMedicalDirector}
                    error={fieldErrors.typeOfSupervisorNeeded}
                  >
                    <Select
                      value={formData.typeOfSupervisorNeeded}
                      onChange={(v) => updateField("typeOfSupervisorNeeded", v)}
                      options={supervisorTypeChoices}
                      placeholder={
                        supervisorTypesLoading
                          ? "Loading…"
                          : !eligibilityComplete
                            ? "Select an occupation first"
                            : "Select type of supervision"
                      }
                      disabled={supervisorTypesLoading || !eligibilityComplete}
                    />
                  </FormField>
                  {isMdOnly ? null : (
                    <>
                      <FormField
                        label={isPreceptee ? "Preceptor Occupation" : "Occupation"}
                        required={Boolean(formData.typeOfSupervisorNeeded)}
                        error={fieldErrors.superviseeOccupation}
                      >
                        <Select
                          value={formData.superviseeOccupation}
                          onChange={(v) => updateField("superviseeOccupation", v)}
                          options={supervisionOccupationChoices}
                          placeholder={supervisionOccupationPlaceholder}
                        />
                      </FormField>
                      <FormField label="Specialty">
                        <Select
                          value={formData.superviseeSpecialty}
                          onChange={(v) => updateField("superviseeSpecialty", v)}
                          options={supervisionSpecialtyChoices}
                          placeholder={supervisionSpecialtyPlaceholder}
                        />
                      </FormField>
                    </>
                  )}
                  <FormField
                    className="sm:col-span-2"
                    label={isPreceptee ? "Rotation State(s)" : "States of Licensure"}
                    required
                    error={fieldErrors.stateOfLicensure}
                  >
                    <MultiSelect
                      label=""
                      options={stateMultiOptions}
                      value={formData.stateOfLicensure}
                      onChange={(selected) => updateField("stateOfLicensure", selected)}
                      placeholder="Select states..."
                    />
                  </FormField>
                  {isMdOnly ? null : (
                    <>
                      <FormField
                        label="How Soon Do You Need Supervision?"
                        required
                        error={fieldErrors.howSoonLooking}
                      >
                        <Select
                          value={formData.howSoonLooking}
                          onChange={(v) => updateField("howSoonLooking", v)}
                          options={choicesOnly(howSoonOptions)}
                          placeholder={optionsStillLoading ? "Loading…" : "Select timeline"}
                        />
                      </FormField>
                      {isCustomDate && (
                        <FormField label="Looking Date" required error={fieldErrors.lookingDate}>
                          <Input
                            type="date"
                            value={formData.lookingDate}
                            onChange={(e) => updateField("lookingDate", e.target.value)}
                            error={!!fieldErrors.lookingDate}
                          />
                        </FormField>
                      )}
                    </>
                  )}
                  <FormField label="Preferred Format" required error={fieldErrors.preferredFormat}>
                    <Select
                      value={formData.preferredFormat}
                      onChange={(v) => updateField("preferredFormat", v)}
                      options={choicesOnly(formatOptions)}
                      placeholder="Select format"
                    />
                  </FormField>
                  <FormField label="Availability" required error={fieldErrors.availability}>
                    <Select
                      value={formData.availability}
                      onChange={(v) => updateField("availability", v)}
                      options={choicesOnly(availabilityOptions)}
                      placeholder="Select availability"
                    />
                  </FormField>
                  {isMdOnly ? null : (
                  <>
                  <FormField label="Budget Type" required error={fieldErrors.budgetRangeType}>
                    <Select
                      value={formData.budgetRangeType}
                      onChange={(v) => updateField("budgetRangeType", v)}
                      options={choicesOnly(budgetTypeOptions)}
                      placeholder="Select budget type"
                    />
                  </FormField>
                  {formData.budgetRangeType === "MONTHLY" ? (
                    /* Monthly budgets are a single amount stored in budgetRangeEnd (start is 0) */
                    <FormField
                      label="Monthly Budget ($)"
                      required
                      error={fieldErrors.budgetRangeEnd}
                    >
                      <Input
                        type="number"
                        min={0}
                        value={formData.budgetRangeEnd}
                        onChange={(e) => updateField("budgetRangeEnd", e.target.value)}
                        error={!!fieldErrors.budgetRangeEnd}
                      />
                    </FormField>
                  ) : (
                    <>
                      <FormField
                        label="Budget Start ($)"
                        required
                        error={fieldErrors.budgetRangeStart}
                      >
                        <Input
                          type="number"
                          min={0}
                          value={formData.budgetRangeStart}
                          onChange={(e) => updateField("budgetRangeStart", e.target.value)}
                          error={!!fieldErrors.budgetRangeStart}
                        />
                      </FormField>
                      <FormField label="Budget End ($)" required error={fieldErrors.budgetRangeEnd}>
                        <Input
                          type="number"
                          min={0}
                          value={formData.budgetRangeEnd}
                          onChange={(e) => updateField("budgetRangeEnd", e.target.value)}
                          error={!!fieldErrors.budgetRangeEnd}
                        />
                      </FormField>
                    </>
                  )}
                  </>
                  )}
                </div>
                <FormField
                  label="Description of Ideal Supervisor"
                  required
                  error={fieldErrors.idealSupervisor}
                >
                  <TextArea
                    value={formData.idealSupervisor}
                    onChange={(v) => updateField("idealSupervisor", v)}
                    rows={4}
                    placeholder="Describe ideal supervisor…"
                    maxLength={SUPERVISEE_IDEAL_SUPERVISOR_MAX_LENGTH}
                    error={!!fieldErrors.idealSupervisor}
                  />
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {formData.idealSupervisor.length}/{SUPERVISEE_IDEAL_SUPERVISOR_MAX_LENGTH}{" "}
                    characters
                  </p>
                </FormField>
                <FormField
                  label="Introduce Yourself (Optional)"
                  error={fieldErrors.introduction}
                >
                  <TextArea
                    value={formData.introduction}
                    onChange={(v) => updateField("introduction", v)}
                    rows={4}
                    maxLength={SUPERVISEE_IDEAL_SUPERVISOR_MAX_LENGTH}
                    error={!!fieldErrors.introduction}
                  />
                </FormField>
              </section>

              {/* Medical director — own section; checking the box reveals the
                  MD-specific required fields (md* columns). Students (preceptees)
                  may only request a Preceptor, so the section is hidden for them. */}
              {isPreceptee || isStudentOccupation ? null : (
              <section className="space-y-4">
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                  Medical director
                </h3>
                <FormField label="" error={undefined}>
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.needsMedicalDirector}
                      onChange={(e) => {
                        updateField("needsMedicalDirector", e.target.checked);
                        setFieldErrors((prev) => {
                          if (e.target.checked) {
                            if (!prev.typeOfSupervisorNeeded) return prev;
                            const { typeOfSupervisorNeeded: _typeErr, ...rest } = prev;
                            return rest;
                          }
                          const {
                            mdPreferredOccupation: _a,
                            mdPreferredSpecialty: _b,
                            mdHowSoonLooking: _c,
                            mdLookingDate: _d,
                            mdMonthlyBudget: _e,
                            mdIdealDescription: _f,
                            ...rest
                          } = prev;
                          return rest;
                        });
                      }}
                      className="mt-1 h-4 w-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500"
                    />
                    <span>
                      <span className="block text-sm font-medium text-gray-800 dark:text-white/90">
                        Needs a Medical Director
                      </span>
                      <span className="block text-sm text-gray-500 dark:text-gray-400">
                        Can be combined with a supervision type above, or selected on its own.
                      </span>
                    </span>
                  </label>
                </FormField>

                {formData.needsMedicalDirector && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField label="Preferred Occupation (Optional)">
                      <Select
                        value={formData.mdPreferredOccupation}
                        onChange={(v) => {
                          updateField("mdPreferredOccupation", v);
                          updateField("mdPreferredSpecialty", "");
                        }}
                        options={mdOccupationChoices}
                        placeholder={
                          mdOccupationChoices.length === 0 && !supervisorTypesLoading
                            ? "No occupations available"
                            : "Select preferred occupation"
                        }
                      />
                    </FormField>
                    <FormField label="Preferred Specialty (Optional)">
                      <Select
                        value={formData.mdPreferredSpecialty}
                        onChange={(v) => updateField("mdPreferredSpecialty", v)}
                        options={mdSpecialtyChoices}
                        placeholder={
                          !formData.mdPreferredOccupation
                            ? "Select a preferred occupation first"
                            : mdSpecialtyChoices.length === 0
                              ? "No specialties available"
                              : "Select specialty"
                        }
                      />
                    </FormField>
                    <FormField
                      label="How Soon Is a Medical Director Needed?"
                      required
                      error={fieldErrors.mdHowSoonLooking}
                    >
                      <Select
                        value={formData.mdHowSoonLooking}
                        onChange={(v) => updateField("mdHowSoonLooking", v)}
                        options={choicesOnly(howSoonOptions)}
                        placeholder={optionsStillLoading ? "Loading…" : "Select timeline"}
                      />
                    </FormField>
                    {isMdCustomDate && (
                      <FormField label="Looking Date" required error={fieldErrors.mdLookingDate}>
                        <Input
                          type="date"
                          value={formData.mdLookingDate}
                          onChange={(e) => updateField("mdLookingDate", e.target.value)}
                          error={!!fieldErrors.mdLookingDate}
                        />
                      </FormField>
                    )}
                    <FormField
                      label="Monthly Budget for Medical Director ($)"
                      required
                      error={fieldErrors.mdMonthlyBudget}
                    >
                      <Input
                        type="number"
                        min={1}
                        value={formData.mdMonthlyBudget}
                        onChange={(e) => updateField("mdMonthlyBudget", e.target.value)}
                        error={!!fieldErrors.mdMonthlyBudget}
                      />
                    </FormField>
                    <FormField
                      className="sm:col-span-2"
                      label="Describe Your Ideal Medical Director"
                      required
                      error={fieldErrors.mdIdealDescription}
                    >
                      <TextArea
                        value={formData.mdIdealDescription}
                        onChange={(v) => updateField("mdIdealDescription", v)}
                        rows={4}
                        maxLength={SUPERVISEE_IDEAL_SUPERVISOR_MAX_LENGTH}
                        error={!!fieldErrors.mdIdealDescription}
                      />
                    </FormField>
                  </div>
                )}
              </section>
              )}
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

export default EditSuperviseeModal;
