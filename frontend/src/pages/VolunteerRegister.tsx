import { API_BASE_URL } from '../config/api';
import React, { useState, useRef } from 'react';
import { Link } from 'react-router-dom';

interface FormData {
  full_name: string;
  age: string;
  gender: string;
  mobile_number: string;
  email: string;
  city: string;
  state: string;
  preferred_seva: string;
  other_seva: string;
  expected_arrival_date: string;
  expected_departure_date: string;
  accommodation_required: boolean;
  previous_experience: string;
  additional_information: string;
  consent_accepted: boolean;
}

interface FormErrors {
  [key: string]: string;
}

interface SubmissionSuccessData {
  applicationId: string;
  fullName: string;
  preferredSeva: string;
  expectedArrivalDate: string;
  expectedDepartureDate: string;
  status: string;
}

const SEVA_OPTIONS = [
  { id: 'Gau Seva', title: 'Gau Seva', desc: 'Serving, feeding, and grooming cows in the Gaushala', icon: 'pets' },
  { id: 'Kitchen Seva', title: 'Kitchen Seva', desc: 'Annakshetra preparation, serving satvik meals & prasad', icon: 'restaurant' },
  { id: 'Ashram Maintenance', title: 'Ashram Maintenance', desc: 'Cleanliness, temple upkeep, campus gardening & eco-care', icon: 'cleaning_services' },
  { id: 'Event Management', title: 'Event Management', desc: 'Spiritual festivals, utsav logistics, yajnas & pilgrim help', icon: 'celebration' },
  { id: 'General Seva', title: 'General Seva', desc: 'Administrative support, visitor welcoming & ashram chores', icon: 'handshake' },
  { id: 'Other', title: 'Other Seva', desc: 'Specify your unique skill or domain of service', icon: 'volunteer_activism' },
];

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat',
  'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh',
  'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand',
  'West Bengal', 'Delhi', 'Jammu & Kashmir', 'Ladakh', 'Other',
];

const initialForm: FormData = {
  full_name: '',
  age: '',
  gender: 'Prefer not to say',
  mobile_number: '',
  email: '',
  city: '',
  state: 'Uttarakhand',
  preferred_seva: 'Gau Seva',
  other_seva: '',
  expected_arrival_date: '',
  expected_departure_date: '',
  accommodation_required: true,
  previous_experience: '',
  additional_information: '',
  consent_accepted: false,
};

const VolunteerRegister: React.FC = () => {
  const [form, setForm] = useState<FormData>(initialForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submittedData, setSubmittedData] = useState<SubmissionSuccessData | null>(null);
  const bottomErrorRef = useRef<HTMLDivElement>(null);

  const todayStr = new Date().toISOString().split('T')[0];

  const validate = (): boolean => {
    const errs: FormErrors = {};

    if (!form.full_name.trim() || form.full_name.trim().length < 2) {
      errs.full_name = 'Full name is required (at least 2 characters).';
    }

    const ageNum = parseInt(form.age, 10);
    if (!form.age || isNaN(ageNum) || ageNum < 18 || ageNum > 100) {
      errs.age = 'Age must be at least 18 years.';
    }

    const phoneRegex = /^[6-9]\d{9}$/;
    if (!form.mobile_number.trim()) {
      errs.mobile_number = 'Mobile number is required.';
    } else if (!phoneRegex.test(form.mobile_number.trim())) {
      errs.mobile_number = 'Enter a valid 10-digit Indian mobile number (e.g. 9876543210).';
    }

    const emailRegex = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
    if (!form.email.trim()) {
      errs.email = 'Email address is required.';
    } else if (!emailRegex.test(form.email.trim())) {
      errs.email = 'Please provide a valid email address.';
    }

    if (!form.city.trim()) {
      errs.city = 'City is required.';
    }

    if (!form.state.trim()) {
      errs.state = 'State is required.';
    }

    if (!form.preferred_seva) {
      errs.preferred_seva = 'Please select a preferred seva.';
    } else if (form.preferred_seva === 'Other' && !form.other_seva.trim()) {
      errs.other_seva = 'Please specify your preferred seva.';
    }

    if (!form.expected_arrival_date) {
      errs.expected_arrival_date = 'Arrival date is required.';
    } else if (form.expected_arrival_date < todayStr) {
      errs.expected_arrival_date = 'Arrival date cannot be in the past.';
    }

    if (!form.expected_departure_date) {
      errs.expected_departure_date = 'Departure date is required.';
    } else if (form.expected_departure_date < form.expected_arrival_date) {
      errs.expected_departure_date = 'Departure date cannot be earlier than arrival date.';
    }

    if (!form.consent_accepted) {
      errs.consent_accepted = 'You must agree to the rules and consent to data processing.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setForm((prev) => ({ ...prev, [name]: checked }));
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }

    // Clear error for edited field
    if (errors[name]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    if (!validate()) {
      setTimeout(() => {
        const firstError = document.querySelector('.has-error');
        firstError?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 50);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/volunteers/apply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...form,
          age: parseInt(form.age, 10),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to submit application. Please check your inputs.');
      }

      setSubmittedData(data.data);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      console.error('Registration submission error:', err);
      setServerError(err.message || 'Network error: Unable to contact server. Please try again.');
      setTimeout(() => {
        bottomErrorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 50);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setSubmittedData(null);
    setForm(initialForm);
    setErrors({});
    setServerError(null);
  };

  return (
    <div className="bg-[#fbf9f5] min-h-screen pt-24 pb-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb & Navigation Back */}
        <div className="mb-6 flex items-center justify-between">
          <Link
            to="/about"
            className="inline-flex items-center text-sm font-semibold text-[#4b5563] hover:text-[#ee8c2b] transition-colors"
          >
            <span className="material-icons text-base mr-1">arrow_back</span>
            Back to About Ashram
          </Link>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#ee8c2b]/10 text-[#ee8c2b]">
            Divine Seva Intake
          </span>
        </div>

        {/* Page Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#ee8c2b]/15 text-[#ee8c2b] mb-4 shadow-sm">
            <span className="material-icons text-3xl">volunteer_activism</span>
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-[#111827] tracking-tight">
            Volunteer <span className="text-[#ee8c2b]">Registration</span>
          </h1>
          <p className="mt-3 text-base sm:text-lg text-[#4b5563] max-w-2xl mx-auto">
            Dedicate your time and heart to Sanatan Dharma. Join our resident sevaks in cow protection, annakshetra, and sacred temple duties.
          </p>
        </div>

        {/* SUCCESS CONFIRMATION MODAL / CARD */}
        {submittedData ? (
          <div className="bg-white rounded-3xl p-8 sm:p-10 border border-emerald-200 shadow-xl shadow-emerald-500/5 transition-all">
            <div className="text-center">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-5 shadow-sm">
                <span className="material-icons text-4xl">check_circle</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#111827]">
                Application Submitted Successfully!
              </h2>
              <p className="text-sm sm:text-base text-[#4b5563] mt-2 max-w-xl mx-auto">
                Thank you for your interest in volunteering at our Ashram. Our administrative team will review your application and contact you regarding the next steps.
              </p>
            </div>

            {/* Submission Detail Card */}
            <div className="mt-8 bg-stone-50 border border-stone-200/80 rounded-2xl p-6 sm:p-7 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-stone-200 gap-2">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#4b5563]">Application Reference ID</span>
                  <div className="text-2xl font-black text-[#ee8c2b] tracking-wider mt-0.5">
                    {submittedData.applicationId}
                  </div>
                </div>
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold self-start sm:self-auto">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                  Status: Pending Review
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm pt-2">
                <div>
                  <span className="text-xs text-stone-500 block">Applicant Name</span>
                  <span className="font-semibold text-stone-900 text-base">{submittedData.fullName}</span>
                </div>
                <div>
                  <span className="text-xs text-stone-500 block">Selected Seva</span>
                  <span className="font-semibold text-[#ee8c2b] text-base">{submittedData.preferredSeva}</span>
                </div>
                <div>
                  <span className="text-xs text-stone-500 block">Expected Arrival Date</span>
                  <span className="font-semibold text-stone-900">{submittedData.expectedArrivalDate}</span>
                </div>
                <div>
                  <span className="text-xs text-stone-500 block">Expected Departure Date</span>
                  <span className="font-semibold text-stone-900">{submittedData.expectedDepartureDate}</span>
                </div>
              </div>

              {/* Crucial Note */}
              <div className="mt-4 p-4 rounded-xl bg-amber-50/80 border border-amber-200/60 text-xs text-amber-900 flex items-start gap-3">
                <span className="material-icons text-amber-600 text-lg flex-shrink-0 mt-0.5">info</span>
                <p>
                  <strong>Important Notice:</strong> Submitting an application does not mean that the volunteer has been approved. Please wait for official confirmation from our Ashram admin desk before booking your travel arrangements.
                </p>
              </div>
            </div>

            <div className="mt-8 flex flex-col sm:flex-row justify-center gap-4">
              <Link
                to="/"
                className="px-6 py-3 rounded-xl bg-primary text-white font-bold text-center hover:bg-primary-dark transition shadow-md shadow-primary/20"
              >
                Return to Homepage
              </Link>
              <button
                type="button"
                onClick={handleReset}
                className="px-6 py-3 rounded-xl border border-stone-200 bg-white text-stone-700 font-bold hover:bg-stone-50 transition"
              >
                Submit Another Application
              </button>
            </div>
          </div>
        ) : (
          /* REGISTRATION FORM */
          <form
            onSubmit={handleSubmit}
            noValidate
            className="bg-white rounded-3xl p-6 sm:p-10 border border-stone-200/90 shadow-xl shadow-stone-900/5 space-y-10"
          >
            {serverError && (
              <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-start gap-3">
                <span className="material-icons text-red-500 flex-shrink-0 mt-0.5">error_outline</span>
                <div>
                  <p className="font-bold">Submission Failed</p>
                  <p className="text-xs mt-0.5">{serverError}</p>
                </div>
              </div>
            )}

            {/* SECTION 1: Personal Information */}
            <div>
              <div className="flex items-center gap-3 pb-3 border-b border-stone-100">
                <span className="w-8 h-8 rounded-lg bg-[#ee8c2b]/10 text-[#ee8c2b] flex items-center justify-center font-bold text-sm">
                  1
                </span>
                <h2 className="text-xl font-bold text-[#111827]">Personal Information</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-6">
                {/* Full Name */}
                <div className={`sm:col-span-2 ${errors.full_name ? 'has-error' : ''}`}>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#374151] mb-1.5">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="full_name"
                    value={form.full_name}
                    onChange={handleChange}
                    placeholder="Enter your full name as per Govt ID"
                    className={`w-full px-4 py-3 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#ee8c2b] ${
                      errors.full_name ? 'border-red-400 bg-red-50/30' : 'border-stone-200 hover:border-stone-300'
                    }`}
                  />
                  {errors.full_name && <p className="text-xs text-red-500 mt-1">{errors.full_name}</p>}
                </div>

                {/* Age */}
                <div className={errors.age ? 'has-error' : ''}>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#374151] mb-1.5">
                    Age <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    name="age"
                    min="18"
                    max="100"
                    value={form.age}
                    onChange={handleChange}
                    placeholder="Minimum 18 years"
                    className={`w-full px-4 py-3 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#ee8c2b] ${
                      errors.age ? 'border-red-400 bg-red-50/30' : 'border-stone-200 hover:border-stone-300'
                    }`}
                  />
                  {errors.age && <p className="text-xs text-red-500 mt-1">{errors.age}</p>}
                </div>

                {/* Gender */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#374151] mb-1.5">
                    Gender (Optional)
                  </label>
                  <select
                    name="gender"
                    value={form.gender}
                    onChange={handleChange}
                    className="w-full px-4 py-3 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                    <option value="Prefer not to say">Prefer not to say</option>
                  </select>
                </div>

                {/* Mobile Number */}
                <div className={errors.mobile_number ? 'has-error' : ''}>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#374151] mb-1.5">
                    Mobile Number <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-3 text-stone-400 text-sm font-semibold">+91</span>
                    <input
                      type="tel"
                      name="mobile_number"
                      maxLength={10}
                      value={form.mobile_number}
                      onChange={handleChange}
                      placeholder="10-digit mobile"
                      className={`w-full pl-12 pr-4 py-3 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#ee8c2b] ${
                        errors.mobile_number ? 'border-red-400 bg-red-50/30' : 'border-stone-200 hover:border-stone-300'
                      }`}
                    />
                  </div>
                  {errors.mobile_number && <p className="text-xs text-red-500 mt-1">{errors.mobile_number}</p>}
                </div>

                {/* Email Address */}
                <div className={errors.email ? 'has-error' : ''}>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#374151] mb-1.5">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="you@domain.com"
                    className={`w-full px-4 py-3 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#ee8c2b] ${
                      errors.email ? 'border-red-400 bg-red-50/30' : 'border-stone-200 hover:border-stone-300'
                    }`}
                  />
                  {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
                </div>

                {/* City */}
                <div className={errors.city ? 'has-error' : ''}>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#374151] mb-1.5">
                    City <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                    placeholder="Your hometown or current city"
                    className={`w-full px-4 py-3 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#ee8c2b] ${
                      errors.city ? 'border-red-400 bg-red-50/30' : 'border-stone-200 hover:border-stone-300'
                    }`}
                  />
                  {errors.city && <p className="text-xs text-red-500 mt-1">{errors.city}</p>}
                </div>

                {/* State */}
                <div className={errors.state ? 'has-error' : ''}>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#374151] mb-1.5">
                    State / Region <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="state"
                    value={form.state}
                    onChange={handleChange}
                    className="w-full px-4 py-3 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]"
                  >
                    {INDIAN_STATES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  {errors.state && <p className="text-xs text-red-500 mt-1">{errors.state}</p>}
                </div>
              </div>
            </div>

            {/* SECTION 2: Volunteering Details & Preferred Seva */}
            <div>
              <div className="flex items-center gap-3 pb-3 border-b border-stone-100">
                <span className="w-8 h-8 rounded-lg bg-[#ee8c2b]/10 text-[#ee8c2b] flex items-center justify-center font-bold text-sm">
                  2
                </span>
                <h2 className="text-xl font-bold text-[#111827]">Volunteering & Seva Selection</h2>
              </div>

              <div className="mt-6 space-y-6">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#374151] mb-2.5">
                    Select Your Preferred Seva <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {SEVA_OPTIONS.map((item) => {
                      const isSelected = form.preferred_seva === item.id;
                      return (
                        <div
                          key={item.id}
                          onClick={() => setForm((prev) => ({ ...prev, preferred_seva: item.id }))}
                          className={`cursor-pointer rounded-2xl p-4 border text-left transition-all ${
                            isSelected
                              ? 'border-[#ee8c2b] bg-[#ee8c2b]/5 shadow-sm ring-2 ring-[#ee8c2b]/30'
                              : 'border-stone-200 hover:border-stone-300 hover:bg-stone-50/60'
                          }`}
                        >
                          <div className="flex items-center gap-3 mb-2">
                            <span
                              className={`material-icons text-xl ${
                                isSelected ? 'text-[#ee8c2b]' : 'text-stone-400'
                              }`}
                            >
                              {item.icon}
                            </span>
                            <span className="font-bold text-sm text-[#111827]">{item.title}</span>
                          </div>
                          <p className="text-xs text-stone-500 leading-relaxed">{item.desc}</p>
                        </div>
                      );
                    })}
                  </div>
                  {errors.preferred_seva && <p className="text-xs text-red-500 mt-2">{errors.preferred_seva}</p>}
                </div>

                {/* Conditional "Other" Seva Input */}
                {form.preferred_seva === 'Other' && (
                  <div className={`p-4 bg-stone-50 rounded-2xl border border-stone-200 ${errors.other_seva ? 'has-error' : ''}`}>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#374151] mb-1.5">
                      Specify Other Preferred Seva <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="other_seva"
                      value={form.other_seva}
                      onChange={handleChange}
                      placeholder="e.g. Graphic design, plumbing, medical assistance, accounting"
                      className="w-full px-4 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]"
                    />
                    {errors.other_seva && <p className="text-xs text-red-500 mt-1">{errors.other_seva}</p>}
                  </div>
                )}

                {/* Stay Dates: Expected Arrival & Expected Departure */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className={errors.expected_arrival_date ? 'has-error' : ''}>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#374151] mb-1.5">
                      Expected Arrival Date <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      name="expected_arrival_date"
                      min={todayStr}
                      value={form.expected_arrival_date}
                      onChange={handleChange}
                      className={`w-full px-4 py-3 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#ee8c2b] ${
                        errors.expected_arrival_date ? 'border-red-400 bg-red-50/30' : 'border-stone-200 hover:border-stone-300'
                      }`}
                    />
                    {errors.expected_arrival_date && (
                      <p className="text-xs text-red-500 mt-1">{errors.expected_arrival_date}</p>
                    )}
                  </div>

                  <div className={errors.expected_departure_date ? 'has-error' : ''}>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#374151] mb-1.5">
                      Expected Departure Date <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      name="expected_departure_date"
                      min={form.expected_arrival_date || todayStr}
                      value={form.expected_departure_date}
                      onChange={handleChange}
                      className={`w-full px-4 py-3 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#ee8c2b] ${
                        errors.expected_departure_date ? 'border-red-400 bg-red-50/30' : 'border-stone-200 hover:border-stone-300'
                      }`}
                    />
                    {errors.expected_departure_date && (
                      <p className="text-xs text-red-500 mt-1">{errors.expected_departure_date}</p>
                    )}
                  </div>
                </div>

                {/* Accommodation Requirement Radio */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#374151] mb-2">
                    Ashram Accommodation Required? <span className="text-red-500">*</span>
                  </label>
                  <div className="flex items-center gap-6">
                    <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-stone-700">
                      <input
                        type="radio"
                        name="accommodation_required"
                        checked={form.accommodation_required === true}
                        onChange={() => setForm((prev) => ({ ...prev, accommodation_required: true }))}
                        className="w-4 h-4 text-[#ee8c2b] focus:ring-[#ee8c2b]"
                      />
                      <span>Yes, need Ashram dormitory/room stay</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-stone-700">
                      <input
                        type="radio"
                        name="accommodation_required"
                        checked={form.accommodation_required === false}
                        onChange={() => setForm((prev) => ({ ...prev, accommodation_required: false }))}
                        className="w-4 h-4 text-[#ee8c2b] focus:ring-[#ee8c2b]"
                      />
                      <span>No, day seva or arranging own stay</span>
                    </label>
                  </div>
                </div>

                {/* Experience (Optional) */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#374151] mb-1.5">
                    Previous Volunteering or Ashram Experience (Optional)
                  </label>
                  <textarea
                    rows={2}
                    name="previous_experience"
                    value={form.previous_experience}
                    onChange={handleChange}
                    placeholder="Briefly describe any past experience in ashrams, goshalas, or social organizations"
                    className="w-full px-4 py-3 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]"
                  />
                </div>

                {/* Special Info (Optional) */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#374151] mb-1.5">
                    Additional Information or Special Requirements (Optional)
                  </label>
                  <textarea
                    rows={2}
                    name="additional_information"
                    value={form.additional_information}
                    onChange={handleChange}
                    placeholder="Any medical considerations, dietary requirements, or specific seva timings"
                    className="w-full px-4 py-3 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#ee8c2b]"
                  />
                </div>
              </div>
            </div>

            {/* SECTION 3: Ashram Rules & Consent Checkbox */}
            <div className={`p-5 rounded-2xl bg-amber-50/60 border ${errors.consent_accepted ? 'border-red-400 bg-red-50/30 has-error' : 'border-amber-200/80'}`}>
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  name="consent_accepted"
                  checked={form.consent_accepted}
                  onChange={handleChange}
                  className="mt-1 w-5 h-5 rounded border-stone-300 text-[#ee8c2b] focus:ring-[#ee8c2b]"
                />
                <div className="text-xs sm:text-sm text-stone-800 leading-relaxed">
                  <span className="font-bold text-stone-900 block mb-0.5">Ashram Rules & Code of Conduct Agreement</span>
                  I agree to follow the Ashram's rules and guidelines (including maintaining peace, satvik routine, and mutual respect) and consent to the processing of my information for volunteer registration purposes.
                </div>
              </label>
              {errors.consent_accepted && <p className="text-xs text-red-600 mt-2 font-semibold">{errors.consent_accepted}</p>}
            </div>

            {/* Submission Actions */}
            <div className="pt-2 space-y-4">
              {serverError && (
                <div ref={bottomErrorRef} className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-start gap-3">
                  <span className="material-icons text-red-500 flex-shrink-0 mt-0.5">error_outline</span>
                  <div>
                    <p className="font-bold">Submission Failed</p>
                    <p className="text-xs mt-0.5">{serverError}</p>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-3 py-4 px-8 rounded-2xl bg-[#ee8c2b] hover:bg-[#d97b1f] text-white font-extrabold text-base sm:text-lg shadow-lg shadow-[#ee8c2b]/30 transition-all focus:outline-none focus:ring-4 focus:ring-[#ee8c2b]/40 disabled:opacity-60 disabled:cursor-not-allowed hover:-translate-y-0.5"
              >
                {submitting ? (
                  <>
                    <svg className="w-5 h-5 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    <span>Submitting Application...</span>
                  </>
                ) : (
                  <>
                    <span>Submit Volunteer Registration</span>
                    <span className="material-icons text-xl">send</span>
                  </>
                )}
              </button>
              <p className="text-center text-xs text-stone-400 mt-3">
                Your application will be securely sent to the Ashram administrative portal.
              </p>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default VolunteerRegister;
