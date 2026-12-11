/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect } from 'vitest';
import { schemaTypes } from '../index';
import { breweryReportSchema } from '../breweryReport';

describe('Brewery Report Sanity Schema', () => {
  it('is registered with the Studio schema types', () => {
    expect(schemaTypes.map((type) => type.name)).toContain('breweryReport');
  });

  it('exposes the moderation status workflow and resolution notes', () => {
    const fieldNames = breweryReportSchema.fields.map((field) => field.name);
    expect(fieldNames).toEqual(
      expect.arrayContaining([
        'breweryId',
        'brewerySlug',
        'breweryName',
        'reportType',
        'details',
        'selectedAmenities',
        'submittedAt',
        'reporterName',
        'reporterEmail',
        'status',
        'resolutionNotes',
      ])
    );

    const statusField = breweryReportSchema.fields.find((field) => field.name === 'status') as any;
    expect(statusField.initialValue).toBe('new');
    expect(statusField.options.list.map((option: any) => option.value)).toEqual([
      'new',
      'triaged',
      'resolved',
    ]);

    const notesField = breweryReportSchema.fields.find(
      (field) => field.name === 'resolutionNotes'
    ) as any;
    expect(notesField.validation).toBeDefined();
  });

  it('orders the moderation queue by newest submission first', () => {
    expect(breweryReportSchema.orderings[0]).toEqual(
      expect.objectContaining({ name: 'submittedAtDesc' })
    );
  });
});
