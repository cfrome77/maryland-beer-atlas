/* eslint-disable @typescript-eslint/no-explicit-any */

export const BREWERY_REPORT_STATUSES = ['new', 'triaged', 'resolved'] as const;

export const BREWERY_REPORT_TYPE_LABELS: Record<string, string> = {
  hours_change: 'Operating Hours Change',
  closure_notice: 'Closure / Temporary Suspension',
  location_or_contact_update: 'Address, Phone or Website',
  amenity_or_beer_update: 'Amenities, Food & Beer Offerings',
  other: 'Other Details or Corrections',
};

export const breweryReportSchema = {
  name: 'breweryReport',
  title: 'Brewery Report',
  type: 'document',
  groups: [
    { name: 'report', title: 'Report', default: true },
    { name: 'reporter', title: 'Reporter' },
    { name: 'moderation', title: 'Moderation' },
  ],
  fields: [
    {
      name: 'breweryId',
      title: 'Brewery ID',
      type: 'string',
      group: 'report',
      readOnly: true,
      validation: (Rule: any) => Rule.required(),
    },
    {
      name: 'brewerySlug',
      title: 'Brewery Slug',
      type: 'string',
      group: 'report',
      readOnly: true,
      validation: (Rule: any) => Rule.required(),
    },
    {
      name: 'breweryName',
      title: 'Brewery Name',
      type: 'string',
      group: 'report',
      readOnly: true,
      validation: (Rule: any) => Rule.required(),
    },
    {
      name: 'reportType',
      title: 'Report Category',
      type: 'string',
      group: 'report',
      readOnly: true,
      options: {
        list: Object.entries(BREWERY_REPORT_TYPE_LABELS).map(([value, title]) => ({ value, title })),
      },
      validation: (Rule: any) => Rule.required(),
    },
    {
      name: 'details',
      title: 'Submitted Details',
      type: 'text',
      group: 'report',
      readOnly: true,
      rows: 6,
      validation: (Rule: any) => Rule.required().min(5).max(1000),
    },
    {
      name: 'selectedAmenities',
      title: 'Suggested Amenities',
      type: 'array',
      group: 'report',
      readOnly: true,
      of: [{ type: 'string' }],
    },
    {
      name: 'submittedAt',
      title: 'Submitted At',
      type: 'datetime',
      group: 'report',
      readOnly: true,
      initialValue: () => new Date().toISOString(),
      validation: (Rule: any) => Rule.required(),
    },
    {
      name: 'reporterName',
      title: 'Reporter Name',
      type: 'string',
      group: 'reporter',
      readOnly: true,
      description: 'Optional. Personal information supplied by the reporter; handle according to the privacy policy.',
      validation: (Rule: any) => Rule.max(100),
    },
    {
      name: 'reporterEmail',
      title: 'Reporter Email',
      type: 'string',
      group: 'reporter',
      readOnly: true,
      description: 'Optional. Personal information supplied by the reporter; handle according to the privacy policy.',
      validation: (Rule: any) => Rule.email(),
    },
    {
      name: 'status',
      title: 'Moderation Status',
      type: 'string',
      group: 'moderation',
      initialValue: 'new',
      options: {
        list: [
          { title: 'New', value: 'new' },
          { title: 'Triaged', value: 'triaged' },
          { title: 'Resolved', value: 'resolved' },
        ],
        layout: 'radio',
      },
      validation: (Rule: any) =>
        Rule.required().custom((status: any, context: any) => {
          const notes = context?.document?.resolutionNotes;
          if (status === 'resolved' && (!notes || !String(notes).trim())) {
            return 'Add resolution notes before marking a report resolved';
          }
          return true;
        }),
    },
    {
      name: 'resolutionNotes',
      title: 'Resolution Notes',
      type: 'text',
      group: 'moderation',
      rows: 5,
      description: 'Editorial notes describing what was changed or why the report was closed.',
      validation: (Rule: any) =>
        Rule.custom((notes: any, context: any) => {
          const status = context?.document?.status;
          if (status === 'resolved' && (!notes || !String(notes).trim())) {
            return 'Resolution notes are required when the report is resolved';
          }
          return true;
        }),
    },
  ],
  preview: {
    select: {
      breweryName: 'breweryName',
      reportType: 'reportType',
      status: 'status',
      submittedAt: 'submittedAt',
    },
    prepare(selection: any) {
      const { breweryName, reportType, status, submittedAt } = selection;
      const typeLabel = BREWERY_REPORT_TYPE_LABELS[reportType] || 'Brewery Report';
      const submitted = submittedAt ? new Date(submittedAt).toLocaleDateString() : 'Unknown date';
      return {
        title: breweryName ? `${breweryName} — ${typeLabel}` : typeLabel,
        subtitle: `${String(status || 'new').toUpperCase()} · submitted ${submitted}`,
      };
    },
  },
  orderings: [
    {
      title: 'Newest first',
      name: 'submittedAtDesc',
      by: [{ field: 'submittedAt', direction: 'desc' }],
    },
    {
      title: 'Oldest first',
      name: 'submittedAtAsc',
      by: [{ field: 'submittedAt', direction: 'asc' }],
    },
  ],
};
