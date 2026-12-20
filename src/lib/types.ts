export type FieldType =
  | 'text' | 'textarea' | 'url' | 'email' | 'tel' | 'date' | 'datetime'
  | 'number' | 'select' | 'checkbox' | 'attachment' | 'post' | 'image';

/** A field read in the frontend but not listed on the page (map points, form ids, sort keys). */
export const HIDDEN_FIELD_TYPES: FieldType[] = ['post', 'image'];

export interface FieldDef {
  label: string;
  type: FieldType;
}

/** One kind of content, shared by the WordPress and Drupal starters. */
export interface Section {
  /** URL segment, e.g. "events". */
  path: string;
  /** Content type machine name in both CMSs, e.g. "uni_event". */
  type: string;
  label: string;
  singular: string;
  /** Vocabulary / taxonomy machine names attached to the type. */
  vocabularies: string[];
  fields: Record<string, FieldDef>;
  /** Field shown as the date on cards; "published" uses the post date. */
  dateField: string;
  /** Only items whose dateField is in the future are listed. */
  upcoming?: boolean;
  /** With upcoming: the field that decides when an item is over (e.g. a program's end date). */
  until?: string;
  /** Sort by a number field instead of the date or title (e.g. a timeline by year). */
  order?: { field: string; dir: 'asc' | 'desc' };
  /** Fields used by the frontend but not shown in the details list. */
  hidden?: string[];
  /** schema.org type used for JSON-LD on detail pages. */
  schema: string;
  /** Short line under the section title. */
  intro: string;
}

/** A content item, normalised from either CMS. */
export interface Item {
  id: string;
  slug: string;
  section: string;
  title: string;
  summary: string;
  bodyHtml: string;
  /** ISO date of publication. */
  published: string;
  /** Field values keyed by the model key ("start", "location"…), as strings. */
  fields: Record<string, string>;
  terms: string[];
}

export interface Alert {
  title: string;
  severity: 'emergency' | 'warning' | 'info';
  link?: string;
}

export interface SearchHit {
  title: string;
  summary: string;
  section?: string;
  slug?: string;
  url: string;
}

export interface ListOptions {
  limit?: number;
  upcoming?: boolean;
  now?: Date;
}

/** One field of a CMS form (uni-forms / uni_forms "type | Label | required | options"). */
export interface FormField {
  type: 'text' | 'email' | 'tel' | 'number' | 'date' | 'textarea' | 'select' | 'radio' | 'checkbox' | 'file';
  label: string;
  name: string;
  required: boolean;
  options: string[];
}

export interface FormDef {
  id: string;
  title: string;
  intro: string;
  fields: FormField[];
  /** No places left: the CMS refuses new submissions. */
  full: boolean;
}

export interface FormResult {
  ok: boolean;
  errors: Record<string, string>;
  message?: string;
  /** Reference number of a tracked request (311, permits), e.g. "1234-K7QF". */
  ref?: string;
}

/** A file sent with a form: the browser's File, keyed by the form field name. */
export type FormFiles = Record<string, Blob & { name?: string }>;

/** Public status of a tracked request; never the person's answers. */
export interface RequestStatus {
  ref: string;
  status: string;
  label: string;
  form: string;
  submitted: string;
  updated: string;
}

/** A confirmed booking of a facility: only the times. */
export interface Busy {
  start: string;
  end: string;
}

/** An "I want to…" tile on the home page. */
export interface QuickLink {
  label: string;
  url: string;
  icon: string;
}

export interface Redirect {
  target: string;
  code: number;
}

export interface Source {
  name: string;
  list(section: Section, options?: ListOptions): Promise<Item[]>;
  get(section: Section, slug: string): Promise<Item | null>;
  search(query: string): Promise<SearchHit[]>;
  alerts(now?: Date): Promise<Alert[]>;
  /** Starts a newsletter sign-up the visitor agreed to; the CMS sends the confirmation email. */
  subscribe(email: string, lists: string[]): Promise<{ ok: boolean; errors: Record<string, string> }>;
  /** A published form's fields, for forms placed on facilities, programs and boards. */
  form(id: string): Promise<FormDef | null>;
  /** Sends a form with any attached files; the CMS validates, stores and emails it. Context: the page it was on (a facility for bookings). */
  submitForm(id: string, values: Record<string, string>, files?: FormFiles, context?: string): Promise<FormResult>;
  /** Status of a tracked request by its reference number. */
  requestStatus(ref: string): Promise<RequestStatus | null>;
  /** Times a facility is already booked. */
  availability(facility: Item): Promise<Busy[]>;
  /** "I want to…" tiles: the list set in the CMS, or services that have an icon. */
  quickLinks(): Promise<QuickLink[]>;
  /** A standalone page (About, Report a concern) by its address, e.g. "report-a-concern". */
  page(slug: string): Promise<Item | null>;
  /** Where an old address (from the previous website) moved to. */
  redirect(path: string): Promise<Redirect | null>;
}
