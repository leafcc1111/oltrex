import { useState } from 'react'
import type { FC, FormEvent } from 'react'
import { Plus, Mail, Phone, Building, Trash2 } from 'lucide-react'
import type { Project, TeamMember } from '../../types/project'
import { handleEnterKeyNavigation } from '../../utils/keyboardNav'

interface TeamTabProps {
  project: Project
  onAddTeamMember: (member: TeamMember) => void
  onDeleteTeamMember: (memberId: string) => void
}

export const TeamTab: FC<TeamTabProps> = ({
  project,
  onAddTeamMember,
  onDeleteTeamMember,
}) => {
  const [showAddModal, setShowAddModal] = useState(false)
  const [name, setName] = useState('')
  const [role, setRole] = useState('Structural Engineer')
  const [company, setCompany] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [status, setStatus] = useState<TeamMember['status']>('Active')

  const handleAddSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return

    const newMember: TeamMember = {
      id: `t-${Date.now()}`,
      name: name.trim(),
      role,
      company: company.trim() || 'Independent Practice',
      email: email.trim() || 'consultant@domain.com',
      phone: phone.trim() || '+91 98000 00000',
      status,
    }

    onAddTeamMember(newMember)
    setName('')
    setCompany('')
    setEmail('')
    setPhone('')
    setShowAddModal(false)
  }

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-white rounded-xl border border-[#E5DED2] p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] uppercase tracking-wider font-semibold text-[#AD8B5E] block">
            Professional Registry
          </span>
          <h3 className="text-sm font-serif font-semibold text-[#262B27]">
            Project Stakeholders, Architects & Engineering Team
          </h3>
          <p className="text-xs text-[#576059] mt-0.5">
            Key consultants, structural specialists, contractors, and client representatives assigned to this site.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#F5F2EA] bg-[#29483D] hover:bg-[#1F382F] rounded-lg transition-colors shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Team Member</span>
        </button>
      </div>

      {/* Team Members Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {(project.team || []).map((member) => (
          <div
            key={member.id}
            className="bg-white rounded-xl border border-[#E5DED2] p-5 shadow-xs flex flex-col justify-between space-y-4 hover:border-[#AD8B5E] transition-colors"
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-2">
                <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded bg-[#DCE5DC] text-[#29483D]">
                  {member.role}
                </span>
                <span
                  className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${
                    member.status === 'Active'
                      ? 'bg-[#FAF8F5] text-[#29483D] border-[#DCE5DC]'
                      : 'bg-neutral-50 text-neutral-600 border-neutral-200'
                  }`}
                >
                  {member.status}
                </span>
              </div>

              <h4 className="text-base font-serif font-semibold text-[#262B27]">{member.name}</h4>
              <p className="text-xs text-[#576059] mt-0.5 flex items-center gap-1.5">
                <Building className="w-3.5 h-3.5 text-[#AD8B5E]" />
                <span>{member.company}</span>
              </p>
            </div>

            <div className="pt-3 border-t border-[#E5DED2] space-y-2 text-xs">
              <a
                href={`mailto:${member.email}`}
                className="flex items-center gap-2 text-[#576059] hover:text-[#262B27] transition-colors"
              >
                <Mail className="w-3.5 h-3.5 text-neutral-400" />
                <span className="truncate">{member.email}</span>
              </a>

              <a
                href={`tel:${member.phone}`}
                className="flex items-center gap-2 text-[#576059] hover:text-[#262B27] transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-neutral-400" />
                <span className="font-mono">{member.phone}</span>
              </a>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => onDeleteTeamMember(member.id)}
                className="p-1 text-neutral-400 hover:text-red-600 rounded transition-colors text-xs flex items-center gap-1"
                title="Remove member"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="text-[11px]">Remove</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add Member Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-[#262B27]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div 
            className="bg-white rounded-2xl border border-[#E5DED2] p-6 max-w-md w-full shadow-xl space-y-4"
            onKeyDown={(e) => handleEnterKeyNavigation(e)}
          >
            <div className="border-b border-[#E5DED2] pb-3">
              <h4 className="text-base font-serif font-semibold text-[#262B27]">Add Stakeholder / Consultant</h4>
              <p className="text-xs text-[#576059] mt-0.5">
                Register a team member, specialist consultant, or client representative.
              </p>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-xs font-medium text-[#262B27] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ar. Sunita Sen"
                  className="w-full px-3 py-2 bg-white border border-[#E5DED2] rounded-lg focus:outline-none focus:ring-1 focus:ring-[#29483D]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#262B27] mb-1">Role / Specialization</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#E5DED2] rounded-lg text-[#262B27]"
                >
                  <option value="Principal Architect">Principal Architect</option>
                  <option value="Associate Architect">Associate Architect</option>
                  <option value="Structural Engineer">Structural Engineer</option>
                  <option value="MEP Engineer">MEP Engineer</option>
                  <option value="General Civil Contractor">General Civil Contractor</option>
                  <option value="Landscape Architect">Landscape Architect</option>
                  <option value="Geotechnical Specialist">Geotechnical Specialist</option>
                  <option value="Permits / Liaison Consultant">Permits / Liaison Consultant</option>
                  <option value="Client Representative">Client Representative</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#262B27] mb-1">Firm / Organization</label>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="e.g. Atelier Sen Architects"
                  className="w-full px-3 py-2 bg-white border border-[#E5DED2] rounded-lg focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#262B27] mb-1">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="architect@firm.com"
                    className="w-full px-3 py-2 bg-white border border-[#E5DED2] rounded-lg focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#262B27] mb-1">Phone</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98000 00000"
                    className="w-full px-3 py-2 bg-white border border-[#E5DED2] rounded-lg focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#262B27] mb-1">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as TeamMember['status'])}
                  className="w-full px-3 py-2 bg-white border border-[#E5DED2] rounded-lg text-[#262B27]"
                >
                  <option value="Active">Active Team Member</option>
                  <option value="Consulting">Consulting / Advisory</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E5DED2]">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3.5 py-1.5 text-xs text-[#576059] hover:bg-[#FAF8F5] rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-[#F5F2EA] bg-[#29483D] hover:bg-[#1F382F] rounded-lg transition-colors shadow-xs"
                >
                  Add Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
