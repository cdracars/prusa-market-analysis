import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { ArrowUpRight, Clock3 } from "lucide-react";
import {
  dateLabel,
  kindNames,
  money,
  priceNames,
  type MarketItem,
} from "@/lib/market";
export function ListingDialog({
  listing,
  isOpen,
  onClose,
  onReturnFocus,
}: {
  listing: MarketItem | null;
  isOpen: boolean;
  onClose: () => void;
  onReturnFocus: () => void;
}) {
  if (!listing) return null;
  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        className="listing-modal"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          onReturnFocus();
        }}
      >
        <DialogHeader>
          <span className="eyebrow">
            {listing.model} / {kindNames[listing.category]}
          </span>
          <DialogTitle>{listing.title}</DialogTitle>
          <DialogDescription>
            Saved eBay observation · item {listing.id}. Availability is
            unverified.
          </DialogDescription>
        </DialogHeader>
        <div className="modal-price">
          <strong>{money(listing.price, listing.currency)}</strong>
          <span>{priceNames[listing.priceKind]}</span>
        </div>
        <dl className="detail-grid">
          <div>
            <dt>Recorded condition</dt>
            <dd>{listing.condition}</dd>
          </div>
          <div>
            <dt>Shipping</dt>
            <dd>
              {listing.shipping === null
                ? "Not recorded"
                : money(listing.shipping, listing.currency)}
            </dd>
          </div>
          <div>
            <dt>Price with shipping</dt>
            <dd>
              {listing.shipping === null
                ? "Unknown"
                : money(listing.price + listing.shipping, listing.currency)}
            </dd>
          </div>
          <div>
            <dt>Observed</dt>
            <dd>{dateLabel(listing.observedAt)}</dd>
          </div>
        </dl>
        <div className="modal-note">
          <Clock3 size={18} />
          <p>
            {listing.timeBasis}. This is an asking price or bid, not a completed
            sale. Taxes and fees are excluded. Check kit contents and
            availability on eBay.
          </p>
        </div>
        <a
          className="button primary modal-link"
          href={listing.link}
          target="_blank"
          rel="noopener noreferrer"
        >
          View on eBay
          <ArrowUpRight size={17} />
        </a>
      </DialogContent>
    </Dialog>
  );
}
