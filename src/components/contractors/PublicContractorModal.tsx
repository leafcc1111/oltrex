import type { FC } from 'react'
import {
  HardHat,
  MapPin,
  Award,
  X,
  ShieldCheck,
} from 'lucide-react'
import type { PublicContractorProfile } from '../../types/profile'

interface PublicContractorModalProps {
  contractor: PublicContractorProfile | null
  onClose: () => void
  onRequestQuotation?: (contractor: PublicContractorProfile) => void
}

export const PublicContractorModal: FC<PublicContractorModalProps> = ({
  contractor,
  onClose,
  onRequestQuotation,
}) => {
  if (!contractor) return null

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl border border-neutral-200 max-w-lg w-full shadow-2xl overflow-hidden my-8"
      >
        {/* Top Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-neutral-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-neutral-900 text-white flex items-center justify-center shadow-xs">
              <HardHat className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block">
                Contractor Profile
              </span>
              <h3 className="text-base font-bold text-neutral-900">
                {contractor.businessName || contractor.displayName}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-neutral-400 hover:text-neutral-900 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Contact Privacy Notice */}
          <div className="p-3.5 bg-neutral-50 rounded-xl border border-neutral-200 flex items-start gap-2.5 text-xs text-neutral-600">
            <ShieldCheck className="w-4 h-4 text-neutral-700 shrink-0 mt-0.5" />
            <div>
              <strong className="text-neutral-900 block font-semibold">Privacy Boundary Protected</strong>
              Direct telephone and email contacts remain confidential. Quotations and specifications are conducted securely through official OLTREX project workspaces.
            </div>
          </div>

          {/* Primary Details */}
          <div className="space-y-3">
            <div>
              <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                Representative Contact
              </h4>
              <p className="text-xs font-semibold text-neutral-900">
                {contractor.displayName}
              </p>
            </div>

            {contractor.licenseNumber && (
              <div>
                <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                  License & Registrations
                </h4>
                <p className="text-xs font-mono text-neutral-900 bg-neutral-50 px-2.5 py-1 rounded-lg border border-neutral-200 inline-block">
                  {contractor.licenseNumber}
                </p>
              </div>
            )}

            {contractor.yearsExperience ? (
              <div>
                <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                  Industry Track Record
                </h4>
                <p className="text-xs text-neutral-800 flex items-center gap-1.5 font-medium">
                  <Award className="w-3.5 h-3.5 text-neutral-500" />
                  <span>{contractor.yearsExperience} Years in Residential & Civil Construction</span>
                </p>
              </div>
            ) : null}

            {/* Specializations */}
            <div>
              <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
                Core Specializations
              </h4>
              <div className="flex flex-wrap gap-1">
                {contractor.specializations.map((spec) => (
                  <span
                    key={spec}
                    className="px-2 py-0.5 bg-neutral-50 text-neutral-700 text-[10px] font-medium rounded border border-neutral-200"
                  >
                    {spec}
                  </span>
                ))}
              </div>
            </div>

            {/* Operating Locations */}
            <div>
              <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
                Active Service Locations
              </h4>
              <div className="flex flex-wrap gap-1">
                {contractor.serviceLocations.map((loc) => (
                  <span
                    key={loc}
                    className="px-2 py-0.5 bg-white text-neutral-600 text-[10px] rounded border border-neutral-200 flex items-center gap-1"
                  >
                    <MapPin className="w-3 h-3 text-neutral-400" />
                    <span>{loc}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Description */}
            {contractor.description && (
              <div>
                <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                  Professional Methodology
                </h4>
                <p className="text-xs text-neutral-600 leading-relaxed bg-neutral-50 p-3 rounded-xl border border-neutral-200">
                  {contractor.description}
                </p>
              </div>
            )}

            {/* Portfolio Highlights */}
            {contractor.portfolioHighlights && (
              <div>
                <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                  Portfolio Highlights
                </h4>
                <p className="text-xs text-neutral-600 leading-relaxed bg-neutral-50 p-3 rounded-xl border border-neutral-200">
                  {contractor.portfolioHighlights}
                </p>
              </div>
            )}
          </div>

          {/* Modal Footer */}
          <div className="flex items-center justify-end gap-2 pt-4 border-t border-neutral-200">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-neutral-600 hover:text-neutral-900 cursor-pointer"
            >
              Close
            </button>
            {onRequestQuotation && (
              <button
                type="button"
                onClick={() => onRequestQuotation(contractor)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold cursor-pointer transition-colors"
              >
                <span>Request Quotation</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
