import { Request, Response } from 'express';
import {
  createVolunteerApplication,
  getVolunteerApplications,
  getVolunteerApplicationById,
  updateVolunteerStatus,
  checkInVolunteer,
  checkOutVolunteer,
  updateVolunteerRemarks,
  getVolunteerDashboardStats,
  checkSubmissionRateLimit,
  VolunteerStatus,
} from '../services/volunteerService.js';
import {
  sendVolunteerStatusEmail,
  sendEmail,
  renderEmailTemplate,
} from '../services/emailService.js';

/**
 * Public endpoint to submit a volunteer application.
 * Performs rigorous frontend + backend validation and anti-spam checks.
 */
export async function submitApplicationHandler(req: Request, res: Response): Promise<void> {
  try {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkSubmissionRateLimit(clientIp)) {
      res.status(429).json({
        success: false,
        message: 'Too many applications submitted from your IP address. Please wait an hour before submitting again.',
      });
      return;
    }

    const {
      full_name,
      age,
      gender,
      mobile_number,
      email,
      city,
      state,
      preferred_seva,
      other_seva,
      expected_arrival_date,
      expected_departure_date,
      accommodation_required,
      previous_experience,
      additional_information,
      consent_accepted,
    } = req.body;

    // Field existence checks
    if (!full_name || full_name.trim().length < 2) {
      res.status(400).json({ success: false, message: 'Full name is required (minimum 2 characters).' });
      return;
    }

    const parsedAge = Number(age);
    if (isNaN(parsedAge) || parsedAge < 18 || parsedAge > 100) {
      res.status(400).json({ success: false, message: 'Volunteers must be at least 18 years of age.' });
      return;
    }

    const phoneRegex = /^[6-9]\d{9}$/;
    if (!mobile_number || !phoneRegex.test(mobile_number.trim())) {
      res.status(400).json({ success: false, message: 'Please provide a valid 10-digit Indian mobile number.' });
      return;
    }

    const emailRegex = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
    if (!email || !emailRegex.test(email.trim())) {
      res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
      return;
    }

    if (!city || !city.trim()) {
      res.status(400).json({ success: false, message: 'City is required.' });
      return;
    }

    if (!state || !state.trim()) {
      res.status(400).json({ success: false, message: 'State is required.' });
      return;
    }

    const allowedSevas = ['Gau Seva', 'Kitchen Seva', 'Ashram Maintenance', 'Event Management', 'General Seva', 'Other'];
    if (!preferred_seva || !allowedSevas.includes(preferred_seva)) {
      res.status(400).json({ success: false, message: 'Please select a valid Preferred Seva option.' });
      return;
    }

    if (preferred_seva === 'Other' && (!other_seva || !other_seva.trim())) {
      res.status(400).json({ success: false, message: 'Please specify your Preferred Seva when selecting Other.' });
      return;
    }

    // Date validations
    if (!expected_arrival_date || !expected_departure_date) {
      res.status(400).json({ success: false, message: 'Expected arrival and departure dates are required.' });
      return;
    }

    const todayStr = new Date().toISOString().split('T')[0];
    if (expected_arrival_date < todayStr) {
      res.status(400).json({ success: false, message: 'Arrival date cannot be in the past.' });
      return;
    }

    if (expected_departure_date < expected_arrival_date) {
      res.status(400).json({ success: false, message: 'Departure date cannot be earlier than arrival date.' });
      return;
    }

    if (!consent_accepted) {
      res.status(400).json({ success: false, message: 'You must agree to the Ashram rules and data consent.' });
      return;
    }

    const application = await createVolunteerApplication({
      full_name,
      age: parsedAge,
      gender: gender || undefined,
      mobile_number,
      email,
      city,
      state,
      preferred_seva,
      other_seva,
      expected_arrival_date,
      expected_departure_date,
      accommodation_required: Boolean(accommodation_required),
      previous_experience,
      additional_information,
      consent_accepted: true,
    });

    // Send confirmation email to applicant asynchronously
    sendEmail({
      to: application.email,
      subject: `Seva Application Received (${application.application_id}) - Akhand Bharat Parishad`,
      html: renderEmailTemplate({
        title: 'Volunteer Application Received',
        preheader: `Application ${application.application_id} received`,
        bodyContentHtml: `
          <div style="text-align: center; margin-bottom: 20px;">
            <span class="badge">Application Received</span>
          </div>
          <h2 style="font-size: 20px; font-weight: 800; color: #111827; margin: 0 0 16px 0; text-align: center;">
            Namaste, ${application.full_name}!
          </h2>
          <p style="color: #4b5563; font-size: 14px; text-align: center; margin-bottom: 24px;">
            Thank you for offering your seva at <strong>Akhand Bharat Parishad Akhada Peeth</strong>. Your application has been received and is currently under review by our Ashram committee.
          </p>
          <div style="background-color: #faf9f7; border: 1px solid #edebe8; border-radius: 12px; padding: 18px 20px; margin: 20px 0;">
            <table width="100%" cellpadding="6" cellspacing="0" style="font-size: 13px;">
              <tr>
                <td width="40%" style="font-weight: 700; color: #6b7280;">Application ID:</td>
                <td style="color: #111827; font-weight: 700;">${application.application_id}</td>
              </tr>
              <tr>
                <td style="font-weight: 700; color: #6b7280;">Preferred Seva:</td>
                <td style="color: #111827;">${application.preferred_seva}</td>
              </tr>
              <tr>
                <td style="font-weight: 700; color: #6b7280;">Arrival Date:</td>
                <td style="color: #111827;">${application.expected_arrival_date}</td>
              </tr>
              <tr>
                <td style="font-weight: 700; color: #6b7280;">Status:</td>
                <td style="color: #d97706; font-weight: 700;">Pending Review</td>
              </tr>
            </table>
          </div>
          <p style="font-size: 13px; color: #4b5563;">
            You will receive an update once your application is reviewed. For inquiries, you can reply directly to this email.
          </p>
        `,
      }),
    }).catch((err) => console.warn('[VOLUNTEER SUBMISSION EMAIL WARNING]:', err));

    res.status(201).json({
      success: true,
      message: 'Application Submitted Successfully!',
      data: {
        applicationId: application.application_id,
        fullName: application.full_name,
        preferredSeva: application.preferred_seva === 'Other' && application.other_seva ? application.other_seva : application.preferred_seva,
        expectedArrivalDate: application.expected_arrival_date,
        expectedDepartureDate: application.expected_departure_date,
        status: 'Pending Review',
      },
    });
  } catch (error: any) {
    console.error('[VOLUNTEER CONTROLLER] Error in submitApplicationHandler:', error);
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to submit volunteer application.',
    });
  }
}

/**
 * Admin: Get paginated volunteer applications with filters and search.
 */
export async function getApplicationsHandler(req: Request, res: Response): Promise<void> {
  try {
    const { search, status, seva, page, limit } = req.query;

    const result = await getVolunteerApplications({
      search: search as string,
      status: status as string,
      seva: seva as string,
      page: page ? parseInt(page as string, 10) : 1,
      limit: limit ? parseInt(limit as string, 10) : 10,
    });

    res.status(200).json({
      success: true,
      data: result.applications,
      pagination: {
        total: result.total,
        page: result.page,
        totalPages: result.totalPages,
      },
    });
  } catch (error: any) {
    console.error('[VOLUNTEER CONTROLLER] Error in getApplicationsHandler:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch volunteer applications.',
    });
  }
}

/**
 * Admin: Get single volunteer application by ID.
 */
export async function getApplicationByIdHandler(req: Request, res: Response): Promise<void> {
  try {
    const id = req.params.id as string;
    const application = await getVolunteerApplicationById(id);

    res.status(200).json({
      success: true,
      data: application,
    });
  } catch (error: any) {
    console.error('[VOLUNTEER CONTROLLER] Error in getApplicationByIdHandler:', error);
    res.status(404).json({
      success: false,
      message: error.message || 'Volunteer application not found.',
    });
  }
}

/**
 * Admin: Update application status.
 */
export async function updateStatusHandler(req: Request, res: Response): Promise<void> {
  try {
    const id = req.params.id as string;
    const { status, remarks } = req.body;

    if (!status) {
      res.status(400).json({ success: false, message: 'Status is required.' });
      return;
    }

    const updated = await updateVolunteerStatus(id, status as VolunteerStatus, remarks);

    // Dispatch status update email to volunteer
    if (updated.email) {
      sendVolunteerStatusEmail({
        volunteerName: updated.full_name,
        volunteerEmail: updated.email,
        applicationId: updated.application_id,
        status: updated.status,
        remarks: updated.admin_remarks,
        arrivalDate: updated.expected_arrival_date,
      }).catch((err) => console.warn('[VOLUNTEER STATUS EMAIL WARNING]:', err));
    }

    res.status(200).json({
      success: true,
      message: `Application status updated to ${status}.`,
      data: updated,
    });
  } catch (error: any) {
    console.error('[VOLUNTEER CONTROLLER] Error in updateStatusHandler:', error);
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to update status.',
    });
  }
}

/**
 * Admin: Check-in approved volunteer upon arrival.
 */
export async function checkInHandler(req: Request, res: Response): Promise<void> {
  try {
    const id = req.params.id as string;
    const { remarks } = req.body;

    const updated = await checkInVolunteer(id, remarks);

    res.status(200).json({
      success: true,
      message: 'Volunteer successfully checked in!',
      data: updated,
    });
  } catch (error: any) {
    console.error('[VOLUNTEER CONTROLLER] Error in checkInHandler:', error);
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to check in volunteer.',
    });
  }
}

/**
 * Admin: Check-out volunteer upon departure.
 */
export async function checkOutHandler(req: Request, res: Response): Promise<void> {
  try {
    const id = req.params.id as string;
    const { remarks } = req.body;

    const updated = await checkOutVolunteer(id, remarks);

    res.status(200).json({
      success: true,
      message: 'Volunteer successfully checked out.',
      data: updated,
    });
  } catch (error: any) {
    console.error('[VOLUNTEER CONTROLLER] Error in checkOutHandler:', error);
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to check out volunteer.',
    });
  }
}

/**
 * Admin: Add or update internal remarks.
 */
export async function updateRemarksHandler(req: Request, res: Response): Promise<void> {
  try {
    const id = req.params.id as string;
    const { remarks } = req.body;

    if (remarks === undefined) {
      res.status(400).json({ success: false, message: 'Remarks text is required.' });
      return;
    }

    const updated = await updateVolunteerRemarks(id, remarks);

    res.status(200).json({
      success: true,
      message: 'Remarks updated successfully.',
      data: updated,
    });
  } catch (error: any) {
    console.error('[VOLUNTEER CONTROLLER] Error in updateRemarksHandler:', error);
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to update remarks.',
    });
  }
}

/**
 * Admin: Get aggregate statistics for dashboard and volunteer portal.
 */
export async function getStatsHandler(_req: Request, res: Response): Promise<void> {
  try {
    const stats = await getVolunteerDashboardStats();

    res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error: any) {
    console.error('[VOLUNTEER CONTROLLER] Error in getStatsHandler:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to load volunteer statistics.',
    });
  }
}
