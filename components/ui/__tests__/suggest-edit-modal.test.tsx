import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SuggestEditModal } from '../suggest-edit-modal';

describe('SuggestEditModal Component', () => {
  const defaultProps = {
    breweryId: 'test-brewery',
    brewerySlug: 'test-brewery',
    breweryName: 'Test Craft Brewery',
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders trigger button and opens modal when clicked', () => {
    render(<SuggestEditModal {...defaultProps} />);

    const triggerBtn = screen.getByRole('button', { name: /suggest an edit/i });
    expect(triggerBtn).toBeInTheDocument();

    // Modal should not be open initially
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Click trigger to open modal
    fireEvent.click(triggerBtn);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Reporting update for')).toBeInTheDocument();
    expect(screen.getByText('Test Craft Brewery')).toBeInTheDocument();
  });

  it('closes modal when close button is clicked', async () => {
    render(<SuggestEditModal {...defaultProps} />);

    fireEvent.click(screen.getByRole('button', { name: /suggest an edit/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    const closeBtn = screen.getByRole('button', { name: /close modal/i });
    fireEvent.click(closeBtn);

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('handles form inputs and successful API submission', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, message: 'Thank you!' }),
    });
    global.fetch = mockFetch;

    render(<SuggestEditModal {...defaultProps} />);

    fireEvent.click(screen.getByRole('button', { name: /suggest an edit/i }));

    const detailsTextarea = screen.getByPlaceholderText(/e\.g\., Open 2 PM/i);
    fireEvent.change(detailsTextarea, {
      target: { value: 'New taproom hours on Friday: 3pm to 10pm.' },
    });

    const submitBtn = screen.getByRole('button', { name: /submit suggestion/i });
    expect(submitBtn).not.toBeDisabled();

    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith('/api/reports', expect.objectContaining({
        method: 'POST',
      }));
      expect(screen.getByText('Suggestion Received!')).toBeInTheDocument();
    });
  });

  it('displays error message when API request fails', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error: 'Server temporarily unavailable' }),
    });
    global.fetch = mockFetch;

    render(<SuggestEditModal {...defaultProps} />);

    fireEvent.click(screen.getByRole('button', { name: /suggest an edit/i }));

    const detailsTextarea = screen.getByPlaceholderText(/e\.g\., Open 2 PM/i);
    fireEvent.change(detailsTextarea, {
      target: { value: 'New taproom hours on Friday: 3pm to 10pm.' },
    });

    fireEvent.click(screen.getByRole('button', { name: /submit suggestion/i }));

    await waitFor(() => {
      expect(screen.getByText('Server temporarily unavailable')).toBeInTheDocument();
    });
  });

  it('filters initial amenities to the master list and removes duplicates', () => {
    render(
      <SuggestEditModal
        {...defaultProps}
        initialAmenities={['Dog Friendly', 'Dog Friendly', 'Free Helicopter Rides', 'Live Music']}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /suggest an edit/i }));

    expect(screen.getByText('2 selected')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Dog Friendly' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Live Music' })).toBeChecked();
    expect(screen.queryByRole('checkbox', { name: 'Free Helicopter Rides' })).not.toBeInTheDocument();
  });

  it('submits an empty selectedAmenities array when all amenities are unchecked', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, message: 'Thank you!' }),
    });
    global.fetch = mockFetch;

    render(
      <SuggestEditModal
        {...defaultProps}
        initialAmenities={['Dog Friendly', 'Outdoor Seating']}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /suggest an edit/i }));

    fireEvent.click(screen.getByRole('checkbox', { name: 'Dog Friendly' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Outdoor Seating' }));
    expect(screen.getByText('0 selected')).toBeInTheDocument();

    const detailsTextarea = screen.getByPlaceholderText(/e\.g\., Open 2 PM/i);
    fireEvent.change(detailsTextarea, {
      target: { value: 'These amenities are no longer offered at this location.' },
    });

    fireEvent.click(screen.getByRole('button', { name: /submit suggestion/i }));

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/reports',
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('"selectedAmenities":[]'),
        })
      );
    });
  });

  it('renders preconfigured amenities checklist and supports toggling checkboxes', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, message: 'Thank you!' }),
    });
    global.fetch = mockFetch;

    render(
      <SuggestEditModal
        {...defaultProps}
        initialAmenities={['Dog Friendly', 'Outdoor Seating']}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /suggest an edit/i }));

    expect(screen.getByText('Brewery Amenities & Features')).toBeInTheDocument();
    expect(screen.getByText('2 selected')).toBeInTheDocument();

    const dogFriendlyCheckbox = screen.getByRole('checkbox', { name: 'Dog Friendly' });
    const outdoorSeatingCheckbox = screen.getByRole('checkbox', { name: 'Outdoor Seating' });
    const foodTrucksCheckbox = screen.getByRole('checkbox', { name: 'Food Trucks' });

    expect(dogFriendlyCheckbox).toBeChecked();
    expect(outdoorSeatingCheckbox).toBeChecked();
    expect(foodTrucksCheckbox).not.toBeChecked();

    // Toggle off Dog Friendly, toggle on Food Trucks
    fireEvent.click(dogFriendlyCheckbox);
    fireEvent.click(foodTrucksCheckbox);

    expect(dogFriendlyCheckbox).not.toBeChecked();
    expect(foodTrucksCheckbox).toBeChecked();
    expect(screen.getByText('2 selected')).toBeInTheDocument();

    // Add details and submit
    const detailsTextarea = screen.getByPlaceholderText(/e\.g\., Open 2 PM/i);
    fireEvent.change(detailsTextarea, {
      target: { value: 'Updated amenities list with food trucks.' },
    });

    const submitBtn = screen.getByRole('button', { name: /submit suggestion/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/reports',
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('"selectedAmenities":["Outdoor Seating","Food Trucks"]'),
        })
      );
    });
  });


  it('includes the anti-spam honeypot field in the submission payload', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ success: true, message: 'Thank you!' }),
    });
    global.fetch = mockFetch;

    render(<SuggestEditModal {...defaultProps} />);

    fireEvent.click(screen.getByRole('button', { name: /suggest an edit/i }));

    const detailsTextarea = screen.getByPlaceholderText(/e\.g\., Open 2 PM/i);
    fireEvent.change(detailsTextarea, {
      target: { value: 'The patio now has new heaters.' },
    });

    fireEvent.click(screen.getByRole('button', { name: /submit suggestion/i }));

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        '/api/reports',
        expect.objectContaining({
          body: expect.stringContaining('"website":""'),
        })
      );
    });
  });

  it('surfaces rate-limit failures instead of showing success', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      json: async () => ({ error: 'Too many suggestions submitted. Please try again later.' }),
    });
    global.fetch = mockFetch;

    render(<SuggestEditModal {...defaultProps} />);

    fireEvent.click(screen.getByRole('button', { name: /suggest an edit/i }));

    const detailsTextarea = screen.getByPlaceholderText(/e\.g\., Open 2 PM/i);
    fireEvent.change(detailsTextarea, {
      target: { value: 'The patio now has new heaters.' },
    });

    fireEvent.click(screen.getByRole('button', { name: /submit suggestion/i }));

    await waitFor(() => {
      expect(
        screen.getByText('Too many suggestions submitted. Please try again later.')
      ).toBeInTheDocument();
      expect(screen.queryByText('Suggestion Received!')).not.toBeInTheDocument();
    });
  });

  it('does not show success when the server omits a success flag', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ message: 'Something happened' }),
    });
    global.fetch = mockFetch;

    render(<SuggestEditModal {...defaultProps} />);

    fireEvent.click(screen.getByRole('button', { name: /suggest an edit/i }));

    const detailsTextarea = screen.getByPlaceholderText(/e\.g\., Open 2 PM/i);
    fireEvent.change(detailsTextarea, {
      target: { value: 'The patio now has new heaters.' },
    });

    fireEvent.click(screen.getByRole('button', { name: /submit suggestion/i }));

    await waitFor(() => {
      expect(
        screen.getByText('Failed to submit report. Please try again.')
      ).toBeInTheDocument();
      expect(screen.queryByText('Suggestion Received!')).not.toBeInTheDocument();
      });
    });

  describe('accessibility: focus management', () => {
    const focusableSelector =
      'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

    it('focuses the first field when opened', async () => {
      render(<SuggestEditModal {...defaultProps} />);
      fireEvent.click(screen.getByRole('button', { name: /suggest an edit/i }));

      const select = screen.getByLabelText(/category of update/i);
      await waitFor(() => expect(select).toHaveFocus());
    });

    it('traps Tab focus within the modal and wraps in both directions', async () => {
      render(<SuggestEditModal {...defaultProps} />);
      fireEvent.click(screen.getByRole('button', { name: /suggest an edit/i }));

      const dialog = screen.getByRole('dialog');
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(focusableSelector));
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      last.focus();
      fireEvent.keyDown(dialog, { key: 'Tab' });
      expect(first).toHaveFocus();

      fireEvent.keyDown(dialog, { key: 'Tab', shiftKey: true });
      expect(last).toHaveFocus();
    });

    it('returns focus to the trigger when closed with the close button', async () => {
      render(<SuggestEditModal {...defaultProps} />);
      const trigger = screen.getByRole('button', { name: /suggest an edit/i });
      fireEvent.click(trigger);
      expect(screen.getByRole('dialog')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /close modal/i }));

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      await waitFor(() => expect(trigger).toHaveFocus());
    });

    it('returns focus to the trigger when closed with Escape', async () => {
      render(<SuggestEditModal {...defaultProps} />);
      const trigger = screen.getByRole('button', { name: /suggest an edit/i });
      fireEvent.click(trigger);
      expect(screen.getByRole('dialog')).toBeInTheDocument();

      fireEvent.keyDown(window, { key: 'Escape' });

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      await waitFor(() => expect(trigger).toHaveFocus());
    });
  });
});
