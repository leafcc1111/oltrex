import { useState } from 'react'
import type { FC, FormEvent } from 'react'
import { Plus, Mail, Phone, Building, Trash2, Edit3 } from 'lucide-react'
import type { Project, TeamMember } from '../../types/project'
import { ConfirmModal } from '../common/ConfirmModal'
import { InfoButton } from '../common/InfoButton'
import { PLANNING_GUIDANCE } from '../../data/planningGuidance'
import { useModalScrollLock } from '../../utils/modalScrollLock'
import { handleEnterKeyNavigation } from '../../utils/keyboardNav'

interface TeamTabProps {
  project: Project
  onAddTeamMember: (member: TeamMember) => void
  onUpdateTeamMember?: (member: TeamMember) => void
  onDeleteTeamMember: (memberId: string) => void
}

const ROLES = [
  'Principal Architect',
  'Associate Architect',
  'Structural Engineer',
  'MEP Engineer',
  'General Civil Contractor',
  'Landscape Architect',
  'Geotechnical Specialist',
  'Permits / Liaison Consultant',
  'Interior Designer',
  'Quantity Surveyor / Cost Estimator',
  'Site Supervisor / Project Manager',
  'Client Representative',
]

export const TeamTab: FC<TeamTabProps> = ({
  project,
  onAddTeamMember,
  onUpdateTeamMember,
  onDeleteTeamMember,
}) => {
  const [showMemberModal, setShowMemberModal] = useState(false)
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null)

  const [name, setName] = useState('')
  const [role, setRole] = useState('')
  const [company, setCompany] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [status, setStatus] = useState<TeamMember['status'] | ''>('')
  const [errors, setErrors] = useState<{ role?: string; status?: string }>({})

  // Discard & Delete confirmations
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false)
  const [memberToDelete, setMemberToDelete] = useState<string | null>(null)

  // Scroll lock
  useModalScrollLock(showMemberModal)

  const openAddModal = () => {
    setEditingMember(null)
    setName('')
    setRole('')
    setCompany('')
    setEmail('')
    setPhone('')
    setStatus('')
    setErrors({})
    setShowMemberModal(true)
  }

  const openEditModal = (member: TeamMember) => {
    setEditingMember(member)
    setName(member.name)
    setRole(member.role)
    setCompany(member.company === '—' ? '' : member.company)
    setEmail(member.email || '')
    setPhone(member.phone || '')
    setStatus(member.status)
    setErrors({})
    setShowMemberModal(true)
  }

  const isFormDirty = () => {
    if (!editingMember) {
      return Boolean(name.trim() || company.trim() || email.trim() || phone.trim() || role || status)
    }
    return (
      name.trim() !== editingMember.name ||
      role !== editingMember.role ||
      company.trim() !== (editingMember.company === '—' ? '' : editingMember.company) ||
      email.trim() !== (editingMember.email || '') ||
      phone.trim() !== (editingMember.phone || '') ||
      status !== editingMember.status
    )
  }

  const handleCloseModal = () => {
    if (isFormDirty()) {
      setShowDiscardConfirm(true)
    } else {
      setShowMemberModal(false)
      setEditingMember(null)
    }
  }

  const handleConfirmDiscard = () => {
    setShowDiscardConfirm(false)
    setShowMemberModal(false)
    setEditingMember(null)
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return

    const errs: { role?: string; status?: string } = {}
    if (!role) errs.role = 'Please select a professional role / specialization.'
    if (!status) errs.status = 'Please select an engagement status.'

    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      return
    }

    if (editingMember) {
      if (onUpdateTeamMember) {
        onUpdateTeamMember({
          ...editingMember,
          name: name.trim(),
          role,
          company: company.trim() || '—',
          email: email.trim(),
          phone: phone.trim(),
          status: status as TeamMember['status'],
        })
      }
    } else {
      const newMember: TeamMember = {
        id: `t-${Date.now()}`,
        name: name.trim(),
        role,
        company: company.trim() || '—',
        email: email.trim(),
        phone: phone.trim(),
        status: status as TeamMember['status'],
      }
      onAddTeamMember(newMember)
    }

    setShowMemberModal(false)
    setEditingMember(null)
  }

  const handleConfirmDelete = () => {
    if (memberToDelete) {
      onDeleteTeamMember(memberToDelete)
      setMemberToDelete(null)
    }
  }

  return (
    <div className="space-y-7">
      {/* Top Header Card */}
      <div className="bg-white rounded-2xl border border-[#E5DDD5] p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div>
          <span className="text-xs uppercase tracking-wider font-bold text-[#C65D36] block">
            Professional Registry
          </span>
          <h3 className="text-lg sm:text-xl font-extrabold text-[#24211F]">
            Project Stakeholders, Architects & Engineering Team
          </h3>
          <p className="text-xs sm:text-[13px] text-[#716A64] mt-1">
            Key consultants, structural specialists, contractors, and client representatives assigned to this site.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-[13px] font-bold text-white bg-[#C65D36] hover:bg-[#A94A2B] rounded-xl transition-colors shadow-xs cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Team Member</span>
        </button>
      </div>

      {/* Team Members Grid */}
      {(project.team || []).length === 0 ? (
        <div className="p-10 text-center border border-dashed border-[#E5DDD5] rounded-2xl text-sm text-[#716A64] bg-white">
          No team members added yet. Click &quot;Add Team Member&quot; to assign architects, engineers, or contractors.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {(project.team || []).map((member) => (
            <div
              key={member.id}
              className="bg-white rounded-2xl border border-[#E5DDD5] p-6 shadow-xs flex flex-col justify-between space-y-4 hover:border-[#C65D36] transition-colors group"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2.5">
                  <span className="text-xs uppercase tracking-wider font-bold px-3 py-1 rounded-full bg-[#F6E7DF] text-[#C65D36] border border-[#F6E7DF]">
                    {member.role}
                  </span>
                  <span
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                      member.status === 'Active'
                        ? 'bg-[#F6F3EE] text-[#24211F] border-[#E5DDD5]'
                        : 'bg-neutral-50 text-neutral-600 border-neutral-200'
                    }`}
                  >
                    {member.status}
                  </span>
                </div>

                <h4 className="text-lg font-bold text-[#24211F]">{member.name}</h4>
                <p className="text-xs sm:text-[13px] text-[#716A64] mt-1 flex items-center gap-1.5">
                  <Building className="w-4 h-4 text-[#C65D36] shrink-0" />
                  <span className="font-medium">{member.company || '—'}</span>
                </p>
              </div>

              {(member.email || member.phone) && (
                <div className="pt-3.5 border-t border-[#E5DDD5] space-y-2 text-xs sm:text-[13px]">
                  {member.email && (
                    <a
                      href={`mailto:${member.email}`}
                      className="flex items-center gap-2 text-[#716A64] hover:text-[#24211F] transition-colors"
                    >
                      <Mail className="w-4 h-4 text-[#716A64]" />
                      <span className="truncate">{member.email}</span>
                    </a>
                  )}

                  {member.phone && (
                    <a
                      href={`tel:${member.phone}`}
                      className="flex items-center gap-2 text-[#716A64] hover:text-[#24211F] transition-colors"
                    >
                      <Phone className="w-4 h-4 text-[#716A64]" />
                      <span className="font-mono">{member.phone}</span>
                    </a>
                  )}
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-1.5 border-t border-[#E5DDD5]">
                <button
                  type="button"
                  onClick={() => openEditModal(member)}
                  className="p-1.5 text-neutral-400 hover:text-[#C65D36] rounded-lg hover:bg-[#F6E7DF] transition-colors text-xs flex items-center gap-1 cursor-pointer"
                  title="Edit stakeholder"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span className="text-xs font-medium">Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMemberToDelete(member.id)}
                  className="p-1.5 text-neutral-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors text-xs flex items-center gap-1 cursor-pointer"
                  title="Remove member"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="text-xs font-medium">Remove</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Member Modal */}
      {showMemberModal && (
        <div
          className="fixed inset-0 z-50 bg-[#24211F]/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overscroll-contain"
          onClick={handleCloseModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-[#E5DDD5] max-w-md w-full shadow-2xl flex flex-col max-h-[85vh] overflow-hidden overscroll-contain animate-in zoom-in-95 duration-150"
            onKeyDown={(e) => handleEnterKeyNavigation(e)}
          >
            <div className="p-5 border-b border-[#E5DDD5] bg-[#F6F3EE] shrink-0">
              <h4 className="text-lg font-bold text-[#24211F]">
                {editingMember ? 'Edit Stakeholder / Consultant' : 'Add Stakeholder / Consultant'}
              </h4>
              <p className="text-xs text-[#716A64] mt-0.5">
                {editingMember ? 'Update consultant contact details and project role.' : 'Register a team member, specialist consultant, or client representative.'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 text-xs overscroll-contain">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-[#24211F]">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <InfoButton guidance={PLANNING_GUIDANCE.teamName} />
                </div>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ar. Sunita Sen"
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-[#24211F]">
                    Role / Specialization <span className="text-red-500">*</span>
                  </label>
                  <InfoButton guidance={PLANNING_GUIDANCE.teamRole} />
                </div>
                <select
                  value={role}
                  onChange={(e) => {
                    setRole(e.target.value)
                    if (errors.role) setErrors((prev) => ({ ...prev, role: undefined }))
                  }}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm text-[#24211F]"
                >
                  <option value="">Select a role</option>
                  {ROLES.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                {errors.role && <p className="text-xs text-red-600 mt-1">{errors.role}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#24211F] mb-1">
                  Firm / Organization <span className="text-[#716A64] font-normal">(optional)</span>
                </label>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="e.g. Atelier Sen Architects"
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="block text-xs font-semibold text-[#24211F]">
                    Contact Details <span className="text-[#716A64] font-normal">(optional)</span>
                  </span>
                  <InfoButton guidance={PLANNING_GUIDANCE.teamContact} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-[#716A64] mb-1">Email</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="architect@firm.com"
                      className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-[#716A64] mb-1">Phone</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98000 00000"
                      className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm focus:outline-none font-mono focus:ring-2 focus:ring-[#C65D36]/20 focus:border-[#C65D36]"
                    />
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-[#24211F]">
                    Status <span className="text-red-500">*</span>
                  </label>
                  <InfoButton guidance={PLANNING_GUIDANCE.teamStatus} />
                </div>
                <select
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value as TeamMember['status'])
                    if (errors.status) setErrors((prev) => ({ ...prev, status: undefined }))
                  }}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E5DDD5] rounded-xl text-sm text-[#24211F]"
                >
                  <option value="">Select status</option>
                  <option value="Active">Active Team Member</option>
                  <option value="Consulting">Consulting / Advisory</option>
                </select>
                {errors.status && <p className="text-xs text-red-600 mt-1">{errors.status}</p>}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-[#E5DDD5]">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 text-xs font-medium text-[#716A64] hover:bg-[#F6F3EE] rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-[#C65D36] hover:bg-[#A94A2B] rounded-xl transition-colors shadow-xs cursor-pointer"
                >
                  {editingMember ? 'Save Changes' : 'Add Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Discard Confirmation Modal */}
      <ConfirmModal
        isOpen={showDiscardConfirm}
        title="Discard Unsaved Changes?"
        message="You have modified stakeholder details that have not been saved. Are you sure you want to discard your changes?"
        confirmText="Discard Changes"
        cancelText="Keep Editing"
        variant="warning"
        onConfirm={handleConfirmDiscard}
        onCancel={() => setShowDiscardConfirm(false)}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={memberToDelete !== null}
        title="Remove Team Member?"
        message="Are you sure you want to remove this team member from the project registry? This action cannot be undone."
        confirmText="Confirm Delete"
        cancelText="Cancel"
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setMemberToDelete(null)}
      />
    </div>
  )
}
