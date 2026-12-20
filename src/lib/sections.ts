import type { Section } from './types';

/**
 * The shared content model. Keys and machine names match the
 * uni-wordpress plugins and university-drupal modules, so one frontend reads both.
 */
export const SECTIONS: Section[] = [
  {
    path: 'degrees', type: 'uni_degree', label: 'Degrees & programs', singular: 'Degree program', schema: 'EducationalOccupationalProgram',
    vocabularies: ['uni_school', 'uni_subject', 'uni_interest', 'uni_campus', 'uni_audience'], dateField: '', order: { field: 'title', dir: 'asc' },
    intro: 'Degrees, certificates and programs of study.',
    fields: {
      level: { label: 'Level', type: 'select' },
      award: { label: 'Degree awarded', type: 'text' },
      format: { label: 'Format', type: 'select' },
      duration: { label: 'Length', type: 'text' },
      credits: { label: 'Credit hours', type: 'number' },
      starts: { label: 'Start terms', type: 'text' },
      tuition: { label: 'Tuition', type: 'text' },
      requirements: { label: 'Admission requirements', type: 'textarea' },
      outcomes: { label: 'Career outcomes', type: 'textarea' },
      apply_url: { label: 'Apply now', type: 'url' },
      info_url: { label: 'Request information', type: 'url' },
      visit_url: { label: 'Plan a visit', type: 'url' },
      contact: { label: 'Admissions contact', type: 'email' },
      catalog_url: { label: 'Courses and requirements', type: 'url' },
      deadline: { label: 'Next application deadline', type: 'date' },
    },
    hidden: ['apply_url', 'info_url', 'visit_url', 'catalog_url'],
  },
  {
    path: 'courses', type: 'uni_course', label: 'Course catalog', singular: 'Course', schema: 'Course',
    vocabularies: ['uni_school', 'uni_subject'], dateField: '', order: { field: 'code', dir: 'asc' },
    intro: 'Courses with credits, prerequisites and when they are offered.',
    fields: {
      code: { label: 'Course number', type: 'text' },
      credits: { label: 'Credits', type: 'number' },
      prerequisites: { label: 'Prerequisites', type: 'text' },
      terms: { label: 'Offered', type: 'text' },
      format: { label: 'Format', type: 'select' },
      instructor: { label: 'Instructor', type: 'post' },
    },
  },
  {
    path: 'centers', type: 'uni_center', label: 'Centers & clinics', singular: 'Center', schema: 'Organization',
    vocabularies: ['uni_school'], dateField: '', order: { field: 'title', dir: 'asc' },
    intro: 'Research centers, institutes and clinics.',
    fields: {
      location: { label: 'Location', type: 'text' },
      email: { label: 'Email', type: 'email' },
      phone: { label: 'Phone', type: 'tel' },
      website: { label: 'Website', type: 'url' },
      apply_url: { label: 'Apply or get help', type: 'url' },
      director: { label: 'Director', type: 'post' },
    },
  },
  {
    path: 'academic-calendar', type: 'uni_term_date', label: 'Academic calendar', singular: 'Calendar date', schema: 'Event',
    vocabularies: ['uni_term'], dateField: 'date', upcoming: true, until: 'end', order: { field: 'date', dir: 'asc' },
    intro: 'Term dates, registration, breaks, exams and commencement.',
    fields: {
      date: { label: 'Date', type: 'date' },
      end: { label: 'Last day', type: 'date' },
      category: { label: 'Kind', type: 'select' },
    },
  },
  {
    path: 'news', type: 'uni_news', label: 'News', singular: 'News', schema: 'NewsArticle',
    vocabularies: ['uni_news_category'], dateField: 'published',
    intro: 'Announcements and updates.',
    fields: {
      subtitle: { label: 'Subtitle', type: 'text' },
      media_contact: { label: 'Media contact', type: 'text' },
      source_url: { label: 'Source', type: 'url' },
    },
  },
  {
    path: 'events', type: 'uni_event', label: 'Events', singular: 'Event', schema: 'Event',
    vocabularies: ['uni_event_type'], dateField: 'start', upcoming: true,
    intro: 'Lectures, performances, open houses and campus events.',
    fields: {
      start: { label: 'Starts', type: 'datetime' },
      end: { label: 'Ends', type: 'datetime' },
      location: { label: 'Location', type: 'text' },
      address: { label: 'Address', type: 'textarea' },
      cost: { label: 'Cost', type: 'text' },
      organizer: { label: 'Organizer', type: 'text' },
      registration_url: { label: 'Register', type: 'url' },
      online_url: { label: 'Join online', type: 'url' },
      accessibility: { label: 'Accessibility', type: 'textarea' },
      department: { label: 'Department', type: 'post' },
    },
  },
  {
    path: 'services', type: 'uni_service', label: 'Student services', singular: 'Service', schema: 'Service',
    vocabularies: ['uni_service_category'], dateField: '',
    intro: 'Apply, register, pay and request online.',
    fields: {
      online_url: { label: 'Do it online', type: 'url' },
      fee: { label: 'Fee', type: 'text' },
      processing_time: { label: 'Processing time', type: 'text' },
      eligibility: { label: 'Who can apply', type: 'textarea' },
      icon: { label: 'Icon', type: 'select' },
      department: { label: 'Department', type: 'post' },
    },
    hidden: ['icon'],
  },
  {
    path: 'departments', type: 'uni_department', label: 'Offices & departments', singular: 'Office', schema: 'Organization',
    vocabularies: [], dateField: '',
    intro: 'Offices, contacts and opening hours.',
    fields: {
      head: { label: 'Director', type: 'text' },
      phone: { label: 'Phone', type: 'tel' },
      email: { label: 'Email', type: 'email' },
      address: { label: 'Address', type: 'textarea' },
      hours: { label: 'Hours', type: 'textarea' },
    },
  },
  {
    path: 'directory', type: 'uni_person', label: 'Faculty & staff', singular: 'Person', schema: 'Person',
    vocabularies: ['uni_directory_group'], dateField: '',
    intro: 'Faculty and staff directory.',
    fields: {
      job_title: { label: 'Title', type: 'text' },
      phone: { label: 'Phone', type: 'tel' },
      email: { label: 'Email', type: 'email' },
      office: { label: 'Office', type: 'text' },
      expertise: { label: 'Areas of expertise', type: 'textarea' },
      education: { label: 'Education', type: 'textarea' },
      office_hours: { label: 'Office hours', type: 'text' },
      media_expert: { label: 'Available to the media', type: 'checkbox' },
    },
  },
  {
    path: 'disclosures', type: 'uni_disclosure', label: 'Consumer information', singular: 'Disclosure', schema: 'DigitalDocument',
    vocabularies: [], dateField: 'updated', order: { field: 'title', dir: 'asc' },
    intro: 'Information the university publishes for students and families, as federal and state law require.',
    fields: {
      kind: { label: 'Requirement', type: 'select' },
      file: { label: 'Document', type: 'attachment' },
      url: { label: 'Open', type: 'url' },
      updated: { label: 'Last updated', type: 'date' },
      office: { label: 'Responsible office', type: 'email' },
    },
  },
  {
    path: 'documents', type: 'uni_document', label: 'Documents', singular: 'Document', schema: 'DigitalDocument',
    vocabularies: ['uni_document_type'], dateField: 'issued',
    intro: 'Plans, reports, forms and ordinances.',
    fields: {
      document_number: { label: 'Number', type: 'text' },
      issued: { label: 'Issued', type: 'date' },
      file: { label: 'File', type: 'attachment' },
      alternative_format: { label: 'Accessible version', type: 'url' },
    },
  },
  {
    path: 'meetings', type: 'uni_meeting', label: 'Board meetings', singular: 'Meeting', schema: 'Event',
    vocabularies: ['uni_public_body'], dateField: 'start',
    intro: 'Agendas, minutes and recordings.',
    fields: {
      start: { label: 'Date', type: 'datetime' },
      status: { label: 'Status', type: 'select' },
      location: { label: 'Location', type: 'text' },
      virtual_url: { label: 'Watch online', type: 'url' },
      agenda: { label: 'Agenda', type: 'attachment' },
      minutes: { label: 'Minutes', type: 'attachment' },
      video_url: { label: 'Recording', type: 'url' },
    },
  },
  {
    path: 'boards', type: 'uni_board', label: 'Boards & committees', singular: 'Board', schema: 'GovernmentOrganization',
    vocabularies: [], dateField: '',
    intro: 'Trustees, senate and committees: who serves and when they meet.',
    hidden: ['form'],
    fields: {
      members: { label: 'Members', type: 'textarea' },
      schedule: { label: 'Meets', type: 'text' },
      seats: { label: 'Seats', type: 'number' },
      vacancies: { label: 'Open seats', type: 'number' },
      apply_url: { label: 'Apply', type: 'url' },
      staff_contact: { label: 'Staff contact', type: 'email' },
      authority: { label: 'Created by', type: 'text' },
      form: { label: 'Application', type: 'post' },
    },
  },
  {
    path: 'bids', type: 'uni_bid', label: 'Purchasing & bids', singular: 'Bid', schema: 'Demand',
    vocabularies: ['uni_bid_category'], dateField: 'due',
    intro: 'Open solicitations and results.',
    fields: {
      number: { label: 'Number', type: 'text' },
      status: { label: 'Status', type: 'select' },
      due: { label: 'Due', type: 'datetime' },
      questions_due: { label: 'Questions due', type: 'datetime' },
      portal_url: { label: 'Bid portal', type: 'url' },
      contact_email: { label: 'Contact', type: 'email' },
    },
  },
  {
    path: 'jobs', type: 'uni_job', label: 'Jobs', singular: 'Job', schema: 'JobPosting',
    vocabularies: ['uni_job_category'], dateField: 'closing_date',
    intro: 'Work for the community.',
    fields: {
      salary: { label: 'Salary', type: 'text' },
      employment_type: { label: 'Type', type: 'select' },
      location: { label: 'Location', type: 'text' },
      closing_date: { label: 'Closes', type: 'date' },
      apply_url: { label: 'Apply', type: 'url' },
    },
  },
  {
    path: 'faq', type: 'uni_faq', label: 'FAQ', singular: 'Question', schema: 'Question',
    vocabularies: ['uni_faq_topic'], dateField: '',
    intro: 'Answers to common questions.',
    fields: {},
  },
  {
    path: 'facilities', type: 'uni_facility', label: 'Venues & spaces', singular: 'Venue', schema: 'CivicStructure',
    vocabularies: ['uni_facility_type'], dateField: '',
    intro: 'Halls, rooms and venues you can rent for conferences and events.',
    hidden: ['lat', 'lng', 'form'],
    fields: {
      address: { label: 'Address', type: 'textarea' },
      capacity: { label: 'Capacity', type: 'number' },
      amenities: { label: 'Amenities', type: 'textarea' },
      rates: { label: 'Rental rates', type: 'textarea' },
      hours: { label: 'Hours', type: 'textarea' },
      accessibility: { label: 'Accessibility', type: 'textarea' },
      booking_url: { label: 'Book', type: 'url' },
      contact_email: { label: 'Contact', type: 'email' },
      phone: { label: 'Phone', type: 'tel' },
      tour_url: { label: 'Virtual tour', type: 'url' },
      packet: { label: 'Rental packet', type: 'attachment' },
      form: { label: 'Booking request', type: 'post' },
      lat: { label: 'Latitude', type: 'number' },
      lng: { label: 'Longitude', type: 'number' },
    },
  },
  {
    path: 'programs', type: 'uni_program', label: 'Continuing education', singular: 'Course or camp', schema: 'EducationEvent',
    vocabularies: ['uni_program_category'], dateField: 'start', upcoming: true, until: 'end',
    intro: 'Noncredit classes, workshops and summer camps.',
    hidden: ['form'],
    fields: {
      start: { label: 'Starts', type: 'date' },
      end: { label: 'Ends', type: 'date' },
      schedule: { label: 'When', type: 'text' },
      location: { label: 'Location', type: 'text' },
      ages: { label: 'Ages', type: 'text' },
      fee: { label: 'Fee', type: 'text' },
      capacity: { label: 'Places', type: 'number' },
      registration_url: { label: 'Register', type: 'url' },
      instructor: { label: 'Instructor', type: 'text' },
      form: { label: 'Registration', type: 'post' },
    },
  },
  {
    path: 'give', type: 'uni_campaign', label: 'Ways to give', singular: 'Campaign', schema: 'CreativeWork',
    vocabularies: [], dateField: '',
    intro: 'Scholarships, research and student support.',
    hidden: ['goal', 'raised'],
    fields: {
      goal: { label: 'Goal', type: 'number' },
      raised: { label: 'Raised so far', type: 'number' },
      donate_url: { label: 'Donate', type: 'url' },
      monthly_url: { label: 'Give monthly', type: 'url' },
      ends: { label: 'Campaign ends', type: 'date' },
      tax_note: { label: 'Tax note', type: 'text' },
    },
  },
  {
    path: 'sponsors', type: 'uni_sponsor', label: 'Sponsors & partners', singular: 'Sponsor', schema: 'Organization',
    vocabularies: [], dateField: '', order: { field: 'order', dir: 'asc' },
    intro: 'Thank you to the sponsors and partners who make this work possible.',
    fields: {
      level: { label: 'Level', type: 'select' },
      website: { label: 'Website', type: 'url' },
      logo: { label: 'Logo', type: 'image' },
      order: { label: 'Order', type: 'number' },
    },
    hidden: ['order'],
  },
  {
    path: 'media', type: 'uni_album', label: 'Media & stories', singular: 'Media item', schema: 'CreativeWork',
    vocabularies: ['uni_collection'], dateField: 'date',
    intro: 'Photos, videos, oral histories and stories.',
    fields: {
      kind: { label: 'Kind', type: 'select' },
      photos: { label: 'Photos', type: 'image' },
      video_url: { label: 'Watch the video', type: 'url' },
      audio_url: { label: 'Listen', type: 'url' },
      transcript: { label: 'Transcript', type: 'textarea' },
      date: { label: 'Date', type: 'date' },
      credit: { label: 'Credit', type: 'text' },
    },
    hidden: ['kind', 'transcript'],
  },
  {
    path: 'history', type: 'uni_milestone', label: 'History', singular: 'Milestone', schema: 'CreativeWork',
    vocabularies: [], dateField: '', order: { field: 'year', dir: 'asc' },
    intro: 'Milestones in the history of the university.',
    hidden: ['year'],
    fields: {
      year: { label: 'Year', type: 'number' },
      date_label: { label: 'Date', type: 'text' },
    },
  },
  // Company sites (uni_portfolio, uni_testimonials, uni_pricing).,
  {
    path: 'testimonials', type: 'uni_testimonial', label: 'Testimonials', singular: 'Testimonial', schema: 'Quotation',
    vocabularies: [], dateField: '',
    intro: 'What clients and partners say about working with us.',
    fields: {
      person: { label: 'Name', type: 'text' },
      role: { label: 'Role', type: 'text' },
      organization: { label: 'Organization', type: 'text' },
      consent: { label: 'Consent to publish', type: 'checkbox' },
    },
  },
];

/** Sections the home page never shows as blocks. */
export const COMPANY_SECTIONS = ['testimonials'];

export function sectionByPath(path: string): Section | undefined {
  return SECTIONS.find((s) => s.path === path);
}

export function sectionByType(type: string): Section | undefined {
  return SECTIONS.find((s) => s.type === type);
}

/** Site-wide alerts (uni_alerts); not a browsable section. */
export const ALERT_SECTION: Section = {
  path: 'alerts', type: 'uni_alert', label: 'Alerts', singular: 'Alert', schema: 'SpecialAnnouncement',
  vocabularies: [], dateField: '', intro: '',
  fields: {
    severity: { label: 'Severity', type: 'select' },
    expires: { label: 'Expires', type: 'datetime' },
    link: { label: 'Link', type: 'url' },
  },
};

/** Standalone pages at /<slug> (WordPress pages, Drupal basic pages); may show a form. */
export const PAGE_SECTION: Section = {
  path: 'pages', type: 'page', label: 'Pages', singular: 'Page', schema: 'WebPage',
  vocabularies: [], dateField: '', intro: '',
  fields: {
    form: { label: 'Form', type: 'post' },
  },
};

/** "By the numbers" figures (uni_stats); shown on the home page, not a browsable section. */
export const STAT_SECTION: Section = {
  path: 'stats', type: 'uni_stat', label: 'Facts & figures', singular: 'Figure', schema: 'CreativeWork',
  vocabularies: [], dateField: '', intro: '', order: { field: 'order', dir: 'asc' },
  fields: {
    value: { label: 'Number', type: 'text' },
    source: { label: 'Source', type: 'text' },
    link: { label: 'Link', type: 'url' },
    order: { label: 'Order', type: 'number' },
  },
};

/** Home page slides (uni_slides); not a browsable section. WordPress uses the featured image. */
export const SLIDE_SECTION: Section = {
  path: 'slides', type: 'uni_slide', label: 'Slides', singular: 'Slide', schema: 'CreativeWork',
  vocabularies: [], dateField: '', intro: '', order: { field: 'weight', dir: 'asc' },
  fields: {
    image: { label: 'Image', type: 'image' },
    alt: { label: 'Image description', type: 'text' },
    link: { label: 'Link', type: 'url' },
    link_text: { label: 'Button text', type: 'text' },
    weight: { label: 'Order', type: 'number' },
  },
};
