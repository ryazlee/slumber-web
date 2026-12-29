import { useEffect, useMemo, useState } from 'react';
import {
  matchLaunchPlace,
  placeById,
  searchLaunchPlaces,
  type PlaceRecord,
} from '../lib/communities/placeCatalog';
import { estimateLaunchPlace } from '../lib/communities/estimatePlace';
import { useCommunityMutations } from '../hooks/useCommunity';
import { getQueryErrorMessage } from '../lib/queryError';
import Popup from './Popup';

type Props = {
  open: boolean;
  onClose: () => void;
  currentPlaceId?: string | null;
};

function grainLabel(place: PlaceRecord): string {
  return place.grain === 'us_state' ? 'US state' : 'Country';
}

export default function PlaceConfirmPopup({ open, onClose, currentPlaceId }: Props) {
  const { confirmPlace, clearPlace } = useCommunityMutations();
  const [draft, setDraft] = useState('');
  const [estimated, setEstimated] = useState<PlaceRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const existing = placeById(currentPlaceId);
    setDraft(existing?.label ?? '');
    setEstimated(existing);
    setError(null);
    void estimateLaunchPlace().then((result) => {
      if (cancelled || existing) return;
      if (result?.place) {
        setEstimated(result.place);
        setDraft(result.place.label);
      }
    });
    return () => { cancelled = true; };
  }, [open, currentPlaceId]);

  const suggestions = useMemo(() => {
    const needle = draft.trim();
    if (!needle) return estimated ? [estimated] : [];
    const results = searchLaunchPlaces(needle, 12);
    if (estimated && !results.some((place) => place.id === estimated.id) && (
      estimated.label.toLowerCase().includes(needle.toLowerCase())
    )) {
      return [estimated, ...results];
    }
    return results;
  }, [draft, estimated]);

  const matched = useMemo(() => {
    const fromCatalog = matchLaunchPlace(draft);
    if (fromCatalog) return fromCatalog;
    const needle = draft.trim().toLowerCase();
    if (!needle) return estimated;
    return suggestions.find((place) => place.label.toLowerCase() === needle) ?? null;
  }, [draft, estimated, suggestions]);

  const handleConfirm = async () => {
    if (!matched) {
      setError('Use a country, or a US state.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await confirmPlace.mutateAsync(matched.id);
      onClose();
    } catch (err) {
      setError(getQueryErrorMessage(err, 'Could not confirm that place.'));
    } finally {
      setBusy(false);
    }
  };

  const handleLeave = async () => {
    const place = placeById(currentPlaceId)?.label ?? 'this community';
    if (!window.confirm(`Leave community?\n\nYou will leave ${place}. People there will no longer see you on the member list.`)) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await clearPlace.mutateAsync();
      onClose();
    } catch (err) {
      setError(getQueryErrorMessage(err, 'Could not leave.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Popup open={open} onClose={onClose} title="Your place" panelClassName="popup-panel--place">
      <p className="community-place-intro">
        {estimated
          ? 'Slumber estimated this place. Confirming it puts you in that community. This is a country, or a US state, never an address.'
          : 'We could not estimate a place. Search for a country or US state, or skip.'}
      </p>

      {estimated ? (
        <div className="community-place-card">
          <p className="community-place-kicker">{currentPlaceId ? 'Your place' : 'Estimated'}</p>
          <p className="community-place-name">{estimated.label}</p>
          <p className="app-muted">
            {currentPlaceId ? grainLabel(estimated) : `${grainLabel(estimated)} · estimated, you can change this`}
          </p>
        </div>
      ) : null}

      <label className="community-place-search">
        <input
          className="community-search-input"
          type="search"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Search a country or US state"
          autoComplete="off"
          aria-label="Search a country or US state"
        />
      </label>
      <p className="community-place-help">Type a country or US state. Slumber does not save an address.</p>

      {suggestions.length === 0 && draft.trim() ? (
        <p className="app-muted">Use a country, or a US state.</p>
      ) : (
        <div className="community-place-list">
          {suggestions.map((place) => (
            <button
              key={place.id}
              type="button"
              className={`community-place-option${matched?.id === place.id ? ' is-selected' : ''}`}
              onClick={() => setDraft(place.label)}
            >
              <span>{place.label}</span>
              <span className="app-muted">{grainLabel(place)}</span>
            </button>
          ))}
        </div>
      )}

      {error ? <p className="admin-error">{error}</p> : null}

      <div className="community-place-actions">
        <button
          type="button"
          className="social-btn"
          disabled={!matched || busy}
          onClick={() => { void handleConfirm(); }}
        >
          {busy ? 'Saving…' : matched ? `Confirm ${matched.label}` : 'Confirm your place'}
        </button>
        {currentPlaceId ? (
          <button
            type="button"
            className="social-btn social-btn--ghost"
            disabled={busy}
            onClick={() => { void handleLeave(); }}
          >
            Leave community
          </button>
        ) : (
          <button type="button" className="social-btn social-btn--ghost" disabled={busy} onClick={onClose}>
            Not now
          </button>
        )}
      </div>
    </Popup>
  );
}
