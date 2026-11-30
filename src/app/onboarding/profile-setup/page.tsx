"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  BriefcaseBusiness,
  ChevronDown,
  FileText,
  IdCard,
  Search,
  Upload,
  UserRound,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { Input } from "@/components/ui/input";
import { useCompleteProfileSetup } from "@/hooks/onboarding/profile-setup-mutation";
import { useCurrentUserQuery } from "@/hooks/user/use-current-user-query";
import { navigateToNextOnboardingStep } from "@/lib/onboarding-navigation";
import { formatUsPhoneNumber, toE164UsPhone } from "@/lib/auth-utils";
import {
  clearProfileSetupDraft,
  draftToProfileSetupFormValues,
  loadProfileSetupDraft,
  saveProfileSetupDraft,
} from "@/lib/profile-setup-draft-storage";
import type { RootState } from "@/store/index";
import {
  ProfileSetupFormData,
  profileSetupSchema,
  PROFILE_IMAGE_ACCEPT,
  PROFILE_OVERVIEW_MAX_LENGTH,
  getMaxProfileServices,
  OFFICE_NO_MAX_LENGTH,
  validateOptionalProfileImage,
  ZIP_CODE_MAX_LENGTH,
} from "@/lib/schemas/profile-setup.schema";
import { toast } from "@/lib/toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useGetCategories } from "@/lib/category-query";
import { ServiceLimitModal } from "@/components/auth/service-limit-modal";
import ProfileSetupPlanPurchaseModals from "@/components/auth/profile-setup-plan-purchase-modals";
import { ServicePlanUpgradeModal } from "@/components/auth/service-plan-upgrade-modal";
import { LegalDocumentModal } from "@/components/legal/legal-document-modal";
import { PRIVACY_POLICY, TERMS_AND_CONDITIONS } from "@/lib/legal-content";
import { extractAuthFromResponse } from "@/lib/auth-session";
import { getRedirectPath } from "@/lib/auth-utils";

const stepItems = [
  { label: "Profile Setup", icon: UserRound, active: true },
  // { label: "Business Documents", icon: FileText, active: false },
  { label: "Portfolio", icon: BriefcaseBusiness, active: false },
  { label: "Identity Verification", icon: IdCard, active: false },
];

// ─── Google Maps helpers ──────────────────────────────────────────────────────

const loadGoogleMapsScript = (callback: () => void) => {
  if (typeof window === "undefined") return;
  if ((window as any).google) {
    callback();
    return;
  }
  const existingScript = document.getElementById("google-maps-script");
  if (existingScript) {
    existingScript.addEventListener("load", callback);
    return;
  }
  const script = document.createElement("script");
  script.src =
    "https://maps.googleapis.com/maps/api/js?key=AIzaSyDTtKExKUXYOVHPTRUIrd_uSH9j940rDcI&libraries=places";
  script.id = "google-maps-script";
  script.async = true;
  script.defer = true;
  script.onload = () => callback();
  document.body.appendChild(script);
};

function parseAddressComponents(components: any[]) {
  let streetNumber = "";
  let route = "";
  let city = "";
  let state = "";
  let country = "";
  let zipCode = "";

  for (const component of components) {
    const types = component.types;
    if (types.includes("street_number")) {
      streetNumber = component.long_name;
    } else if (types.includes("route")) {
      route = component.long_name;
    } else if (
      types.includes("locality") ||
      types.includes("sublocality_level_1")
    ) {
      city = component.long_name;
    } else if (types.includes("administrative_area_level_1")) {
      state = component.long_name;
    } else if (types.includes("country")) {
      country = component.long_name;
    } else if (types.includes("postal_code")) {
      zipCode = component.long_name;
    }
  }

  const streetAddress = [streetNumber, route].filter(Boolean).join(" ");
  return {
    address: streetAddress || "",
    streetName: route || "",
    city,
    state,
    country,
    zipCode: zipCode.replace(/\D/g, ""),
  };
}

// ─────────────────────────────────────────────────────────────────────────────

export default function ProfileSetupOnboardingPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const user = useSelector((state: RootState) => state.auth.user);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const serviceDropdownRef = useRef<HTMLDivElement | null>(null);

  const [serviceSearch, setServiceSearch] = useState("");
  const [isServiceDropdownOpen, setIsServiceDropdownOpen] = useState(false);
  const [isServiceLimitModalOpen, setIsServiceLimitModalOpen] = useState(false);
  const [isServicePlanModalOpen, setIsServicePlanModalOpen] = useState(false);
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState(false);

  // ── Google Maps state ──────────────────────────────────────────────────────
  const mapRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [isMapsLoaded, setIsMapsLoaded] = useState(false);
  const mapInstanceRef = useRef<any>(null);
  const markerInstanceRef = useRef<any>(null);
  const autocompleteInstanceRef = useRef<any>(null);
  // ──────────────────────────────────────────────────────────────────────────

  const completeProfileMutation = useCompleteProfileSetup();
  useCurrentUserQuery();

  const isServiceSubscribed = Boolean(user?.isServiceSubscribed);
  const maxServices = getMaxProfileServices(isServiceSubscribed);

  const {
    register,
    handleSubmit,
    watch,
    getValues,
    reset,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<ProfileSetupFormData>({
    resolver: zodResolver(profileSetupSchema),
    defaultValues: {
      profileImage: null,
      name: user?.name?.trim() ?? "",
      companyName: "",
      phoneNumber: "",
      secondaryPhone: "",
      services: [],
      overview: "",
      label: "",
      address: "",
      streetName: "",
      officeNo: "",
      zipCode: "",
      latitude: "",
      longitude: "",
      country: "",
      state: "",
      city: "",
      acceptTerms: false,
      confirmSmsCapable: false,
    },
  });

  // =========================
  // WATCHERS
  // =========================

  const profileFile = watch("profileImage");
  const companyName = watch("companyName");
  const phoneNumber = watch("phoneNumber");
  const confirmSmsCapable = watch("confirmSmsCapable");
  const selectedServices = watch("services");
  const overview = watch("overview");
  const label = watch("label");
  const address = watch("address");
  const zipCode = watch("zipCode");
  const acceptTerms = watch("acceptTerms");
  const latitude = watch("latitude");
  const longitude = watch("longitude");
  const userId = user?._id ?? null;
  const isDraftReadyRef = useRef(false);

  const isAllRequiredFilled = useMemo(() => {
    const hasCompanyName = Boolean(companyName?.trim());
    const digits = (phoneNumber ?? "").replace(/\D/g, "");
    const hasValidPhone =
      digits.length === 10 || (digits.length === 11 && digits.startsWith("1"));
    const hasConfirmedSms = Boolean(confirmSmsCapable);
    const hasServices =
      Array.isArray(selectedServices) && selectedServices.length > 0;
    const hasLabel = Boolean(label?.trim() && label.trim().length >= 2);
    const hasAddress = Boolean(address?.trim() && address.trim().length >= 3);
    const hasZipCode = Boolean(zipCode?.trim() && zipCode.trim().length >= 3);
    const hasAcceptedTerms = Boolean(acceptTerms);

    return (
      hasCompanyName &&
      hasValidPhone &&
      hasConfirmedSms &&
      hasServices &&
      hasLabel &&
      hasAddress &&
      hasZipCode &&
      hasAcceptedTerms
    );
  }, [
    companyName,
    phoneNumber,
    confirmSmsCapable,
    selectedServices,
    label,
    address,
    zipCode,
    acceptTerms,
  ]);

  useEffect(() => {
    const draft = loadProfileSetupDraft(userId);
    if (draft) {
      reset({
        ...getValues(),
        ...draftToProfileSetupFormValues(draft, user?.name?.trim() ?? ""),
      });
    }

    isDraftReadyRef.current = true;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  useEffect(() => {
    if (!isDraftReadyRef.current) return;

    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    const subscription = watch(() => {
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        void saveProfileSetupDraft(getValues(), userId);
      }, 400);
    });

    return () => {
      subscription.unsubscribe();
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [watch, getValues, userId]);

  useEffect(() => {
    if (!isDraftReadyRef.current) return;

    const persistDraft = () => {
      void saveProfileSetupDraft(getValues(), userId);
    };

    window.addEventListener("beforeunload", persistDraft);
    return () => window.removeEventListener("beforeunload", persistDraft);
  }, [getValues, userId]);

  useEffect(() => {
    if (!isMapsLoaded || !latitude || !longitude) return;

    const lat = Number.parseFloat(latitude);
    const lng = Number.parseFloat(longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

    const map = mapInstanceRef.current;
    const marker = markerInstanceRef.current;
    if (!map || !marker) return;

    map.setCenter({ lat, lng });
    map.setZoom(16);
    marker.setPosition({ lat, lng });
  }, [isMapsLoaded, latitude, longitude]);

  const persistDraftNow = () => saveProfileSetupDraft(getValues(), userId);

  // =========================
  // PREVIEW
  // =========================

  const profilePreviewUrl = useMemo(() => {
    if (!profileFile) return "";
    return URL.createObjectURL(profileFile);
  }, [profileFile]);

  useEffect(() => {
    return () => {
      if (profilePreviewUrl) URL.revokeObjectURL(profilePreviewUrl);
    };
  }, [profilePreviewUrl]);

  const handleProfileImageSelect = (file: File | null) => {
    if (!file) {
      clearErrors("profileImage");
      setValue("profileImage", null, { shouldValidate: true });
      void saveProfileSetupDraft(
        { ...getValues(), profileImage: null },
        userId,
      );
      return;
    }

    const validationError = validateOptionalProfileImage(file);
    if (validationError) {
      toast.error(validationError);
      setValue("profileImage", null, { shouldValidate: true });
      setError("profileImage", { type: "manual", message: validationError });
      return;
    }

    clearErrors("profileImage");
    setValue("profileImage", file, { shouldValidate: true });
    void saveProfileSetupDraft(
      { ...getValues(), profileImage: file },
      userId,
    );
  };

  const { data: categoriesResponse, isLoading: categoriesLoading } =
    useGetCategories(1, 100);

  const categories = categoriesResponse?.data ?? [];

  const selectedServicesText = useMemo(() => {
    if (selectedServices.length === 0) return "Select Services";
    const names = categories
      .filter((cat) => selectedServices.includes(cat._id))
      .map((cat) => cat.name);
    return names.join(", ");
  }, [selectedServices, categories]);

  const filteredServices = categories.filter((category) =>
    category.name.toLowerCase().includes(serviceSearch.toLowerCase()),
  );

  // =========================
  // GOOGLE MAPS — load script
  // =========================

  useEffect(() => {
    loadGoogleMapsScript(() => setIsMapsLoaded(true));
  }, []);

  // =========================
  // GOOGLE MAPS — helpers
  // =========================

  const updateFromPlace = (place: any, lat: number, lng: number) => {
    if (!place.address_components) return;
    const parsed = parseAddressComponents(place.address_components);

    // ✅ Save coordinates to form
    setValue("latitude", String(lat), { shouldValidate: true });
    setValue("longitude", String(lng), { shouldValidate: true });

    if (parsed.address)
      setValue("address", parsed.address.substring(0, 50), {
        shouldValidate: true,
      });
    if (parsed.streetName)
      setValue("streetName", parsed.streetName, { shouldValidate: true });
    if (parsed.zipCode)
      setValue("zipCode", parsed.zipCode.slice(0, ZIP_CODE_MAX_LENGTH), {
        shouldValidate: true,
      });
    if (parsed.country)
      setValue("country", parsed.country, { shouldValidate: true });
    if (parsed.state) setValue("state", parsed.state, { shouldValidate: true });
    if (parsed.city) setValue("city", parsed.city, { shouldValidate: true });
  };

  const geocodeLatLng = (lat: number, lng: number) => {
    const google = (window as any).google;
    if (!google) return;
    const geocoder = new google.maps.Geocoder();
    geocoder.geocode(
      { location: { lat, lng } },
      (results: any, status: any) => {
        if (status === "OK" && results && results[0]) {
          updateFromPlace(results[0], lat, lng);
        }
      },
    );
  };

  // =========================
  // GOOGLE MAPS — init map
  // =========================

  useEffect(() => {
    if (!isMapsLoaded || !mapRef.current) return;

    const google = (window as any).google;
    if (!google) return;

    const defaultLat = 40.74;
    const defaultLng = -73.98;

    const map = new google.maps.Map(mapRef.current, {
      center: { lat: defaultLat, lng: defaultLng },
      zoom: 12,
      mapTypeControl: false,
      fullscreenControl: false,
      streetViewControl: false,
    });
    mapInstanceRef.current = map;

    const marker = new google.maps.Marker({
      position: { lat: defaultLat, lng: defaultLng },
      map,
      draggable: true,
    });
    markerInstanceRef.current = marker;

    // Autocomplete on the dedicated search input
    if (searchInputRef.current) {
      const autocomplete = new google.maps.places.Autocomplete(
        searchInputRef.current,
        { types: ["address"] },
      );
      autocompleteInstanceRef.current = autocomplete;

      autocomplete.addListener("place_changed", () => {
        const place = autocomplete.getPlace();
        if (!place.geometry || !place.geometry.location) return;

        const newLat = place.geometry.location.lat();
        const newLng = place.geometry.location.lng();

        map.setCenter({ lat: newLat, lng: newLng });
        map.setZoom(16);
        marker.setPosition({ lat: newLat, lng: newLng });

        updateFromPlace(place, newLat, newLng);
      });
    }

    // Click on map
    map.addListener("click", (e: any) => {
      if (!e.latLng) return;
      const clickedLat = e.latLng.lat();
      const clickedLng = e.latLng.lng();
      marker.setPosition({ lat: clickedLat, lng: clickedLng });
      geocodeLatLng(clickedLat, clickedLng);
    });

    // Drag marker
    marker.addListener("dragend", () => {
      const pos = marker.getPosition();
      if (!pos) return;
      geocodeLatLng(pos.lat(), pos.lng());
    });
  }, [isMapsLoaded]);

  // =========================
  // SUBMIT
  // =========================

  const onSubmit = async (data: ProfileSetupFormData) => {
    if (data.services.length > maxServices) {
      setError("services", {
        type: "manual",
        message: `You can select up to ${maxServices} services only`,
      });
      return;
    }

    try {
      const response = await completeProfileMutation.mutateAsync({
        name: data.name.trim(),
        profilePicture:
          data.profileImage instanceof File ? data.profileImage : undefined,
        companyName: data.companyName.trim(),
        phone: toE164UsPhone(data.phoneNumber),
        secondaryPhone: data.secondaryPhone?.trim()
          ? toE164UsPhone(data.secondaryPhone)
          : undefined,
        overview: data.overview,
        label: data.label,
        address: [data.address, data.streetName, data.officeNo]
          .filter(Boolean)
          .join(", "),
        country: data.country || "United States",
        state: data.state || "Pennsylvania",
        city: data.city || "Philadelphia",
        zipCode: data.zipCode,
        longitude: data.longitude ? parseFloat(data.longitude) : -75.1652,
        latitude: data.latitude ? parseFloat(data.latitude) : 39.9526,
        categoryIDs: [...new Set(data.services.map((id) => id.trim()).filter(Boolean))],
      });

      toast.fromApiSuccess(response, "Profile setup completed successfully.");

      clearProfileSetupDraft(userId);

      navigateToNextOnboardingStep(router, dispatch, user, {
        apiResponse: response,
        completedFlags: { isProfileCompleted: true },
      });
    } catch (error) {
      toast.fromApiError(
        error,
        "Could not complete profile setup. Please try again.",
      );
    }
  };

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        serviceDropdownRef.current &&
        !serviceDropdownRef.current.contains(event.target as Node)
      ) {
        setIsServiceDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  return (
    <div className="h-screen w-full overflow-hidden bg-white py-3 pr-3 pl-1 md:py-5 md:pr-10 md:pl-0">
      <div className="mx-auto flex h-full w-full max-w-[1440px] flex-col rounded-[32px] bg-white p-0 lg:flex-row">
        {/* ── Mobile stepper ── */}
        <div className="rounded-[16px] bg-[#005864] p-3 lg:hidden">
          <div className="hide-scrollbar flex gap-3 overflow-x-auto">
            {stepItems.map((step) => {
              const Icon = step.icon;
              const isActive = step.active;
              return (
                <div
                  key={`mobile-${step.label}`}
                  className={`flex shrink-0 items-center gap-2 rounded-[10px] px-3 py-2 ${
                    isActive ? "bg-white" : "bg-white/20"
                  }`}
                >
                  <Icon
                    size={16}
                    className={isActive ? "text-[#005864]" : "text-white/80"}
                  />
                  <span
                    className={`text-[13px] font-medium ${
                      isActive ? "text-[#005864]" : "text-white"
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Desktop sidebar ── */}
        <aside className="relative hidden h-full w-[400px] shrink-0 overflow-hidden rounded-[24px] bg-[url('/asset/sidebarbg.png')] bg-cover bg-center bg-no-repeat lg:block">
          <div className="relative z-10 flex h-full w-full items-start px-20 pt-[6em]">
            <div className="flex w-full max-w-[199px] flex-col gap-1">
              {stepItems.map((step, index) => {
                const Icon = step.icon;
                const isLastStep = index === stepItems.length - 1;
                const isActive = step.active;
                return (
                  <div key={step.label} className="flex flex-col">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-[8px] ${
                          isActive ? "bg-white" : "bg-white/30"
                        }`}
                      >
                        <Icon
                          size={23}
                          className={
                            isActive ? "text-[#005864]" : "text-white/70"
                          }
                        />
                      </div>
                      <span
                        className={`text-[14px] leading-[17px] tracking-[-0.008em] ${
                          isActive ? "text-white" : "text-white/60"
                        }`}
                      >
                        {step.label}
                      </span>
                    </div>
                    {!isLastStep && (
                      <div
                        className={`ml-6 h-8 w-px ${isActive ? "bg-white" : "bg-white/30"}`}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </aside>

        {/* ── Main content ── */}
        <main className="flex h-full flex-1 justify-center overflow-y-auto px-4 py-6 sm:px-8 lg:px-16 lg:py-14">
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="w-full max-w-[618px]"
          >
            <h1 className="text-center text-[32px] font-bold leading-[40px] text-[#1C1C1C]">
              Profile Setup
            </h1>

            {/* ========================= */}
            {/* PROFILE IMAGE */}
            {/* ========================= */}

            <div className="mt-8 flex flex-col items-center">
              <input
                ref={fileInputRef}
                type="file"
                accept={PROFILE_IMAGE_ACCEPT}
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0] ?? null;
                  handleProfileImageSelect(file);
                  event.target.value = "";
                }}
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex h-[106px] w-[106px] items-center justify-center overflow-hidden rounded-full border border-dashed border-[#005864] bg-[#F9F9F9]"
              >
                {profilePreviewUrl ? (
                  <img
                    src={profilePreviewUrl}
                    alt="Profile preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Upload size={20} className="text-[#005864]" />
                )}
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-3 text-[16px] font-medium leading-5 text-[#1C1C1C] underline"
              >
                Upload Profile Picture/Logo
              </button>

              <p className="mt-1 text-center text-xs text-[#181818]/60">
                PNG or JPG only, max 5MB (Optional)
              </p>

              {profileFile && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleProfileImageSelect(null);
                  }}
                  className="mt-1 text-xs text-red-500 hover:underline"
                >
                  Remove picture
                </button>
              )}

              {errors.profileImage && (
                <p className="mt-2 text-sm text-red-500">
                  {errors.profileImage.message}
                </p>
              )}
            </div>

            <div className="mt-10 space-y-4">
              {/* ========================= */}
              {/* NAME */}
              {/* ========================= */}

              <div>
                <label className="text-[16px] font-medium leading-5 text-[#1C1C1C]">
                  Full Name (Optional)
                </label>
                <Input
                  {...register("name")}
                  maxLength={32}
                  placeholder="Enter your name"
                  autoComplete="name"
                  className="mt-1 h-12 rounded-[12px] border-0 bg-[#F8F8F8] px-4"
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.name.message}
                  </p>
                )}
              </div>

              {/* ========================= */}
              {/* COMPANY NAME */}
              {/* ========================= */}

              <div>
                <label className="text-[16px] font-medium leading-[22px] tracking-[-0.408px] text-[#1C1C1C]">
                  Company Name <span className="text-red-500">*</span>
                </label>
                <Input
                  {...register("companyName")}
                  maxLength={50}
                  placeholder="ABC"
                  className="mt-1 h-12 rounded-[12px] border-0 bg-[#F8F8F8] px-4 text-[16px] placeholder:text-[rgba(24,24,24,0.8)]"
                />
                {errors.companyName && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.companyName.message}
                  </p>
                )}
              </div>

              {/* ========================= */}
              {/* PHONE NUMBER */}
              {/* ========================= */}

              <div>
                <label className="text-[16px] font-medium leading-[22px] tracking-[-0.408px] text-[#1C1C1C]">
                  Phone Number <span className="text-red-500">*</span>
                </label>
                <div className="mt-1 flex gap-2">
                  <div className="flex h-12 w-[91px] shrink-0 items-center justify-center rounded-[12px] bg-[#F8F8F8]">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-[5px]">
                        <img
                          src="/asset/usa.png"
                          alt="USA flag"
                          width={21}
                          height={15}
                          className="h-[15px] w-[21px] rounded-[2px] object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                        />
                        <span className="text-[16px] font-medium leading-5 text-[#1C1C1C]">
                          +1
                        </span>
                      </div>
                      <ChevronDown
                        size={16}
                        className="text-[rgba(24,24,24,0.8)]"
                        aria-hidden
                      />
                    </div>
                  </div>
                  <Input
                    type="text"
                    inputMode="tel"
                    placeholder="Add phone number"
                    className="h-12 flex-1 rounded-[12px] border-0 bg-[#F8F8F8] px-4 text-[16px] placeholder:text-[rgba(24,24,24,0.8)]"
                    {...register("phoneNumber", {
                      onChange: (event) => {
                        const formattedValue = formatUsPhoneNumber(
                          event.target.value,
                        );
                        setValue("phoneNumber", formattedValue, {
                          shouldValidate: true,
                        });
                      },
                    })}
                  />
                </div>
                {errors.phoneNumber && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.phoneNumber.message}
                  </p>
                )}

                <div className="mt-3 rounded-[14px] border border-[#005864]/20 bg-[#005864]/[0.03] p-4 text-left">
                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      id="confirm-sms-capable"
                      className="mt-1 h-5 w-5 shrink-0 rounded-[4px] border border-[#181818]/60 accent-[#005864]"
                      {...register("confirmSmsCapable")}
                      onChange={(e) => {
                        setValue("confirmSmsCapable", e.target.checked, {
                          shouldValidate: true,
                        });
                      }}
                    />
                    <div className="text-[13px] leading-[20px] text-[#1C1C1C]">
                      <p className="font-semibold text-[#005864]">
                        SMS & Lead Monitoring Confirmation <span className="text-red-500">*</span>
                      </p>
                      <p className="mt-1 text-black/80">
                        I acknowledge and confirm that the number entered:
                      </p>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4.5 text-[13px] text-black/75">
                        <li>Can receive SMS.</li>
                        <li>Is actively monitored by whoever is responsible for responding to leads.</li>
                        <li>Is not a landline or company mainline that cannot receive texts.</li>
                      </ul>
                    </div>
                  </label>
                  {errors.confirmSmsCapable && (
                    <p className="mt-2 text-xs font-medium text-red-500">
                      {errors.confirmSmsCapable.message}
                    </p>
                  )}
                </div>
              </div>

              {/* ========================= */}
              {/* SECONDARY PHONE NUMBER (OPTIONAL) */}
              {/* ========================= */}

              <div>
                <label className="text-[16px] font-medium leading-[22px] tracking-[-0.408px] text-[#1C1C1C]">
                  Secondary Phone Number{" "}
                  <span className="text-xs font-normal text-[#181818]/60">(Optional)</span>
                </label>
                <div className="mt-1 flex gap-2">
                  <div className="flex h-12 w-[91px] shrink-0 items-center justify-center rounded-[12px] bg-[#F8F8F8]">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-[5px]">
                        <img
                          src="/asset/usa.png"
                          alt="USA flag"
                          width={21}
                          height={15}
                          className="h-[15px] w-[21px] rounded-[2px] object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                        />
                        <span className="text-[16px] font-medium leading-5 text-[#1C1C1C]">
                          +1
                        </span>
                      </div>
                      <ChevronDown
                        size={16}
                        className="text-[rgba(24,24,24,0.8)]"
                        aria-hidden
                      />
                    </div>
                  </div>
                  <Input
                    type="text"
                    inputMode="tel"
                    placeholder="Add secondary phone number (optional)"
                    className="h-12 flex-1 rounded-[12px] border-0 bg-[#F8F8F8] px-4 text-[16px] placeholder:text-[rgba(24,24,24,0.8)]"
                    {...register("secondaryPhone", {
                      onChange: (event) => {
                        const formattedValue = formatUsPhoneNumber(
                          event.target.value,
                        );
                        setValue("secondaryPhone", formattedValue, {
                          shouldValidate: true,
                        });
                      },
                    })}
                  />
                </div>
                {errors.secondaryPhone && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.secondaryPhone.message}
                  </p>
                )}
              </div>

              {/* ========================= */}
              {/* SERVICES */}
              {/* ========================= */}

              <div ref={serviceDropdownRef}>
                <label className="text-[16px] font-medium leading-5 text-[#1C1C1C]">
                  Select Service <span className="text-red-500">*</span>
                </label>

                <button
                  type="button"
                  onClick={() => setIsServiceDropdownOpen((prev) => !prev)}
                  className="mt-1 flex h-12 w-full items-center justify-between rounded-[12px] bg-[#F8F8F8] px-4 text-left text-[16px] text-[#1C1C1C]"
                >
                  <span className="truncate pr-3">{selectedServicesText}</span>
                  <ChevronDown
                    size={18}
                    className={`text-black/70 transition-transform ${
                      isServiceDropdownOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <p className="mt-1.5 text-[13px] leading-5 text-black/60">
                  Additional or secondary services can be added later after selecting your primary service.
                </p>

                {errors.services && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.services.message}
                  </p>
                )}

                {isServiceDropdownOpen && (
                  <div className="mt-2 rounded-[12px] bg-[#F9FAFA] p-3">
                    <div className="relative">
                      <Search
                        size={16}
                        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-black/45"
                      />
                      <Input
                        value={serviceSearch}
                        onChange={(e) => setServiceSearch(e.target.value)}
                        placeholder="Search here"
                        className="h-12 rounded-[24px] border-0 bg-[#E6E6E6] pl-11 pr-4 text-[16px] placeholder:text-black/55 focus-visible:ring-0"
                      />
                    </div>

                    <div className="mt-4 max-h-[130px] space-y-3 overflow-y-auto pr-1">
                      {categoriesLoading ? (
                        <p className="text-sm text-black/60">Loading...</p>
                      ) : filteredServices.length === 0 ? (
                        <p className="py-2 text-center text-sm text-black/60">
                          No category found
                        </p>
                      ) : (
                        filteredServices.map((category) => {
                          const checked = selectedServices.includes(
                            category._id,
                          );
                          return (
                            <label
                              key={category._id}
                              className="flex cursor-pointer items-center gap-3"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    if (selectedServices.length >= maxServices) {
                                      if (isServiceSubscribed) {
                                        toast.error(
                                          `You can select up to ${maxServices} services only.`,
                                        );
                                      } else {
                                        setIsServiceLimitModalOpen(true);
                                      }
                                      return;
                                    }
                                    setValue(
                                      "services",
                                      [...selectedServices, category._id],
                                      { shouldValidate: true },
                                    );
                                    return;
                                  }
                                  setValue(
                                    "services",
                                    selectedServices.filter(
                                      (id) => id !== category._id,
                                    ),
                                    { shouldValidate: true },
                                  );
                                }}
                                className="h-5 w-5 rounded-[2px] border border-black/80 accent-[#005864]"
                              />
                              <span className="text-[16px] leading-[22px] text-[#1C1C1C]">
                                {category.name}
                              </span>
                            </label>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* ========================= */}
              {/* OVERVIEW */}
              {/* ========================= */}

              <div>
                <label className="text-[16px] font-medium leading-5 text-[#1C1C1C]">
                  Overview{" "}
                  <span className="text-xs font-normal text-[#181818]/60">(Optional)</span>
                </label>

                <div className="mt-1 rounded-[12px] bg-[#F8F8F8] p-3">
                  <textarea
                    {...register("overview")}
                    maxLength={PROFILE_OVERVIEW_MAX_LENGTH}
                    placeholder="Write here"
                    className="h-[96px] w-full normal-case first-letter:uppercase resize-none bg-transparent text-[16px] leading-5 text-[#1C1C1C] placeholder:text-black/55 outline-none"
                  />
                </div>

                <div className="mt-1.5 flex items-start justify-between gap-3">
                  <p className="text-[13px] leading-5 text-black/60">
                    Tell homeowners about yourself, your company, and the services you offer.
                  </p>
                  <p className="shrink-0 text-right text-[16px] leading-5 text-black/60">
                    {overview?.length ?? 0}/{PROFILE_OVERVIEW_MAX_LENGTH}
                  </p>
                </div>

                {errors.overview && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.overview.message}
                  </p>
                )}
              </div>

              {/* ========================= */}
              {/* GOOGLE MAP — placed before address fields */}
              {/* ========================= */}

              <div className="space-y-3">
                {/* Map search input */}
                <div>
                  <label className="text-[16px] font-medium leading-[22px] tracking-[-0.408px] text-[#1C1C1C]">
                    Search Location <span className="text-red-500">*</span>
                  </label>
                  <input
                    ref={searchInputRef}
                    type="text"
                    placeholder="Search for your address..."
                    className="mt-1 h-12 w-full rounded-[12px] border-0 bg-[#F8F8F8] px-4 text-[16px] text-[#1C1C1C] placeholder:text-black/55 outline-none"
                  />
                </div>

                {/* Map container */}
                <div className="relative h-[200px] w-full overflow-hidden rounded-[12px] border border-[#005864]/30 bg-[#E8F7F7]">
                  {!isMapsLoaded ? (
                    <div className="flex h-full w-full items-center justify-center text-sm font-medium text-[#005864]">
                      Loading Google Maps...
                    </div>
                  ) : (
                    <div ref={mapRef} className="h-full w-full" />
                  )}
                </div>

                <p className="text-[13px] text-black/50">
                  Click on the map or drag the marker to auto-fill the address
                  fields below.
                </p>
              </div>

              {/* LABEL */}

              <div>
                <label className="text-[16px] font-medium leading-[22px] tracking-[-0.408px] text-[#1C1C1C]">
                  Label This Address <span className="text-red-500">*</span>
                </label>
                <Input
                  maxLength={50}
                  {...register("label")}
                  placeholder="e.g., Home, Office"
                  className="mt-1 h-12 rounded-[12px] border-0 bg-[#F8F8F8] px-4"
                />
                {errors.label && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.label.message}
                  </p>
                )}
              </div>

              {/* ADDRESS */}

              <div>
                <label className="text-[16px] font-medium leading-[22px] tracking-[-0.408px] text-[#1C1C1C]">
                  Address <span className="text-red-500">*</span>
                </label>
                <Input
                  {...register("address")}
                  className="mt-1 h-12 rounded-[12px] border-0 bg-[#F8F8F8] px-4"
                />
                {errors.address && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.address.message}
                  </p>
                )}
              </div>

              {/* OFFICE + ZIP */}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-[16px] font-medium leading-[22px] tracking-[-0.408px] text-[#1C1C1C]">
                    Office No.
                  </label>
                  <Input
                    {...register("officeNo", {
                      onChange: (event) => {
                        const value = event.target.value
                          .replace(/[^A-Za-z0-9]/g, "")
                          .slice(0, OFFICE_NO_MAX_LENGTH);
                        setValue("officeNo", value, { shouldValidate: true });
                      },
                    })}
                    className="mt-1 h-12 rounded-[12px] border-0 bg-[#F8F8F8] px-4"
                    maxLength={OFFICE_NO_MAX_LENGTH}
                  />
                  {errors.officeNo && (
                    <p className="mt-1 text-sm text-red-500">
                      {errors.officeNo.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-[16px] font-medium leading-[22px] tracking-[-0.408px] text-[#1C1C1C]">
                    Zip Code <span className="text-red-500">*</span>
                  </label>
                  <Input
                    {...register("zipCode", {
                      onChange: (e) => {
                        const value = e.target.value
                          .replace(/\D/g, "")
                          .slice(0, ZIP_CODE_MAX_LENGTH);
                        setValue("zipCode", value, { shouldValidate: true });
                      },
                    })}
                    className="mt-1 h-12 rounded-[12px] border-0 bg-[#F8F8F8] px-4"
                    inputMode="numeric"
                    maxLength={ZIP_CODE_MAX_LENGTH}
                  />
                  {errors.zipCode && (
                    <p className="mt-1 text-sm text-red-500">
                      {errors.zipCode.message}
                    </p>
                  )}
                </div>
              </div>

              {/* Hidden fields for Google Maps data */}
              <input type="hidden" {...register("country")} />
              <input type="hidden" {...register("state")} />
              <input type="hidden" {...register("city")} />
              <input type="hidden" {...register("latitude")} />
              <input type="hidden" {...register("longitude")} />
            </div>

            <div className="mt-6">
              <label className="flex cursor-pointer items-start gap-2">
                <input
                  type="checkbox"
                  className="mt-0.5 h-5 w-5 rounded-[4px] border border-[#181818]/80 accent-[#005864]"
                  {...register("acceptTerms")}
                  onChange={(e) => {
                    setValue("acceptTerms", e.target.checked, {
                      shouldValidate: true,
                    });
                  }}
                />
                <span className="text-[15px] leading-[19px] text-black/80">
                  I accept the{" "}
                  <button
                    type="button"
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      setIsTermsModalOpen(true);
                    }}
                    className="cursor-pointer font-medium text-[#005864] hover:underline"
                  >
                    Terms & Conditions
                  </button>{" "}
                  and{" "}
                  <button
                    type="button"
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      setIsPrivacyModalOpen(true);
                    }}
                    className="cursor-pointer font-medium text-[#005864] hover:underline"
                  >
                    Privacy Policy
                  </button>
                </span>
              </label>
              {errors.acceptTerms && (
                <p className="mt-1.5 text-sm text-red-500">
                  {errors.acceptTerms.message}
                </p>
              )}
            </div>

            {/* SUBMIT */}

            <button
              type="submit"
              disabled={
                completeProfileMutation.isPending || !isAllRequiredFilled
              }
              className="mx-auto mt-6 block h-12 w-full max-w-[500px] rounded-[12px] bg-[#005864] text-[16px] font-semibold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {completeProfileMutation.isPending
                ? "Please wait..."
                : "Continue"}
            </button>
          </form>

          <ServiceLimitModal
            open={isServiceLimitModalOpen}
            onClose={() => setIsServiceLimitModalOpen(false)}
            onUpgradePlan={() => {
              persistDraftNow();
              setIsServicePlanModalOpen(true);
            }}
            maxServices={maxServices}
          />

          <ServicePlanUpgradeModal
            open={isServicePlanModalOpen}
            onClose={() => setIsServicePlanModalOpen(false)}
            onBeforeCheckout={persistDraftNow}
          />

          <ProfileSetupPlanPurchaseModals
            onTryAgain={() => setIsServicePlanModalOpen(true)}
          />

          <LegalDocumentModal
            open={isTermsModalOpen}
            onClose={() => setIsTermsModalOpen(false)}
            document={TERMS_AND_CONDITIONS}
          />

          <LegalDocumentModal
            open={isPrivacyModalOpen}
            onClose={() => setIsPrivacyModalOpen(false)}
            document={PRIVACY_POLICY}
          />
        </main>
      </div>
    </div>
  );
}
