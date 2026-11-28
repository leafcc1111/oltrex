import { useState, useMemo } from 'react'
import type { FC, FormEvent } from 'react'
import {
  Mail,
  Phone,
  Building,
  Trash2,
  Edit3,
  HardHat,
  Users,
  X,
  CreditCard,
  Briefcase,
  CheckCircle2,
} from 'lucide-react'
import type { Project, TeamMember, LabourPayment } from '../../types/project'
import { ConfirmModal } from '../common/ConfirmModal'
import { useModalScrollLock } from '../../utils/modalScrollLock'
import {
  getStoredLabourPayments,
  addLabourPayment,
  addTransaction,
} from '../../services/financeStorage'
import { formatCurrencyAmount } from '../../data/addressHelper'

interface TeamTabProps {
  project: Project
  onAddTeamMember: (member: TeamMember) => void
  onUpdateTeamMember?: (member: TeamMember) => void
  onDeleteTeamMember: (memberId: string) => void
}

const PROFESSIONAL_ROLES = [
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

const LABOUR_TRADES = [
  'Masonry & Brickwork',
  'Shuttering Carpentry',
  'Steel Fixing & Bar Bending',
  'Concreting & Pouring',
  'Plastering & Curing',
  'Plumbing & Drainage',
  'Concealed Electrification',
  'Flooring & Tiling',
  'Waterproofing & Membrane',
  'Painting & Finishes',
  'General Site Helper',
]

export const TeamTab: FC<TeamTabProps> = ({
  project,
  onAddTeamMember,
  onUpdateTeamMember,
  onDeleteTeamMember,
}) => {
  const [activeCategory, setActiveCategory] = useState<'all' | 'professionals' | 'labour'>('all')
  const [showMemberModal, setShowMemberModal] = useState(false)
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null)
  const [showPaymentModal, setShowPaymentModal] = useState<TeamMember | null>(null)

  // Member Form State
  const [name, setName] = useState('')
  const [role, setRole] = useState('')
  const [category, setCategory] = useState<'professional' | 'contractor' | 'labour'>('professional')
  const [company, setCompany] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [status, setStatus] = useState<TeamMember['status']>('Active')
  const [dailyWageRate, setDailyWageRate] = useState<number>(0)
  const [trade, setTrade] = useState('')
  const [notes, setNotes] = useState('')
  const [errors, setErrors] = useState<{ role?: string }>({})

  // Labour Payment Modal State
  const [paymentAmount, setPaymentAmount] = useState<number>(0)
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().split('T')[0])
  const [daysWorked, setDaysWorked] = useState<number>(0)
  const [paymentMethod, setPaymentMethod] = useState('UPI / Direct Transfer')
  const [paymentNotes, setPaymentNotes] = useState('')

  // Delete confirmation
  const [memberToDelete, setMemberToDelete] = useState<string | null>(null)
  const [paymentCount, setPaymentCount] = useState(0)

  useModalScrollLock(showMemberModal || showPaymentModal !== null)

  // Load Labour Payments for this project
  const projectPayments = useMemo(() => {
    void paymentCount
    return getStoredLabourPayments().filter((p) => p.projectId === project.id)
  }, [project.id, paymentCount])

  const openAddModal = (defaultCat: 'professional' | 'contractor' | 'labour' = 'professional') => {
    setEditingMember(null)
    setName('')
    setRole(defaultCat === 'labour' ? 'Labour / Field Specialist' : '')
    setCategory(defaultCat)
    setCompany('')
    setEmail('')
    setPhone('')
    setStatus('Active')
    setDailyWageRate(defaultCat === 'labour' ? 950 : 0)
    setTrade(defaultCat === 'labour' ? 'Masonry & Brickwork' : '')
    setNotes('')
    setShowMemberModal(true)
  }

  const openEditModal = (member: TeamMember) => {
    setEditingMember(member)
    setName(member.name)
    setRole(member.role)
    setCategory(member.category || 'professional')
    setCompany(member.company === '—' ? '' : member.company)
    setEmail(member.email || '')
    setPhone(member.phone || '')
    setStatus(member.status || 'Active')
    setDailyWageRate(member.dailyWageRate || 0)
    setTrade(member.trade || '')
    setNotes(member.notes || '')
    setShowMemberModal(true)
  }

  const openPaymentModal = (member: TeamMember) => {
    setShowPaymentModal(member)
    const initialDays = 12
    setDaysWorked(initialDays)
    setPaymentAmount((member.dailyWageRate || 900) * initialDays)
    setPaymentDate(new Date().toISOString().split('T')[0])
    setPaymentMethod('UPI / Direct Transfer')
    setPaymentNotes(`Wage payment for ${member.name} (${member.trade || member.role})`)
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return

    if (!role) {
      setErrors({ role: 'Please select or enter a role.' })
      return
    }

    if (editingMember) {
      if (onUpdateTeamMember) {
        onUpdateTeamMember({
          ...editingMember,
          name: name.trim(),
          role,
          category,
          company: company.trim() || '—',
          email: email.trim(),
          phone: phone.trim(),
          status,
          dailyWageRate: category === 'labour' ? Number(dailyWageRate) : undefined,
          trade: category === 'labour' ? trade : undefined,
          notes: notes.trim() || undefined,
        })
      }
    } else {
      const newMember: TeamMember = {
        id: `t-${Date.now()}`,
        name: name.trim(),
        role,
        category,
        company: company.trim() || '—',
        email: email.trim(),
        phone: phone.trim(),
        status,
        dailyWageRate: category === 'labour' ? Number(dailyWageRate) : undefined,
        trade: category === 'labour' ? trade : undefined,
        notes: notes.trim() || undefined,
      }
      onAddTeamMember(newMember)
    }

    setShowMemberModal(false)
    setEditingMember(null)
  }

  const handleRecordPayment = (e: FormEvent) => {
    e.preventDefault()
    if (!showPaymentModal || paymentAmount <= 0) return

    const newPayment: LabourPayment = addLabourPayment({
      projectId: project.id,
      teamMemberId: showPaymentModal.id,
      teamMemberName: showPaymentModal.name,
      amount: paymentAmount,
      paymentDate,
      daysWorked,
      paymentStatus: 'Paid',
      paymentMethod,
      referenceNotes: paymentNotes,
    })

    // Also mirror into financial transactions ledger for accounting integrity
    addTransaction({
      projectId: project.id,
      projectName: project.name,
      transactionType: 'expense',
      category: 'Labour',
      amount: paymentAmount,
      currency: project.currency.code || 'INR',
      paymentDate,
      paymentStatus: 'Paid',
      description: `Disbursement to ${showPaymentModal.name}: ${daysWorked} days (${paymentNotes})`,
      recipientType: 'labour',
      recipientName: showPaymentModal.name,
      linkedMemberId: showPaymentModal.id,
      invoiceRef: `LAB-REF-${newPayment.id.slice(-5)}`,
    })

    setPaymentCount((c) => c + 1)
    setShowPaymentModal(null)
  }

  const handleConfirmDelete = () => {
    if (memberToDelete) {
      onDeleteTeamMember(memberToDelete)
      setMemberToDelete(null)
    }
  }

  const members = project.team || []
  const filteredMembers = members.filter((m) => {
    if (activeCategory === 'professionals') return m.category !== 'labour'
    if (activeCategory === 'labour') return m.category === 'labour'
    return true
  })

  return (
    <div className="space-y-6">
      {/* Under Development Status Notice */}
      <div className="bg-neutral-50 rounded-2xl border border-neutral-200 p-4 sm:p-5 flex items-start gap-3.5">
        <div className="w-2 h-2 rounded-full bg-neutral-400 mt-1.5 shrink-0" />
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold text-neutral-900">Module Under Development</span>
            <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-neutral-200 text-neutral-700">Preview</span>
          </div>
          <p className="text-xs text-neutral-500 leading-relaxed max-w-3xl">
            Automated workforce payroll and wage disbursements are under active development. Team member assignments and project roles remain operational.
          </p>
        </div>
      </div>

      {/* Top Header Card */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-4 sm:p-6 lg:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 sm:pb-6 border-b border-neutral-200">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="text-[11px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-neutral-100 text-neutral-800 border border-neutral-200">
                Team & Labour
              </span>
              <span className="text-xs text-neutral-500 font-mono">
                {members.length} Stakeholders Assigned
              </span>
            </div>
            <h3 className="text-lg sm:text-xl font-bold tracking-tight text-neutral-900">
              Project Team & Workforce
            </h3>
            <p className="text-xs text-neutral-500 mt-1 max-w-xl leading-relaxed">
              Manage architectural consultants, structural engineers, and trade specialists with daily wage logs.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto shrink-0">
            <button
              type="button"
              onClick={() => openAddModal('professional')}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 min-h-[42px] sm:min-h-0 text-xs font-semibold text-neutral-800 bg-white hover:bg-neutral-50 border border-neutral-200 rounded-xl transition-colors cursor-pointer"
            >
              <Briefcase className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
              <span>Add Consultant</span>
            </button>
            <button
              type="button"
              onClick={() => openAddModal('labour')}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 sm:py-1.5 min-h-[42px] sm:min-h-0 text-xs font-semibold text-white bg-neutral-900 hover:bg-black rounded-xl transition-colors cursor-pointer"
            >
              <HardHat className="w-3.5 h-3.5 shrink-0" />
              <span>Add Workforce</span>
            </button>
          </div>
        </div>

        {/* Category Filters */}
        <div className="pt-4 flex items-center justify-between gap-3 overflow-x-auto max-w-full">
          <div className="inline-flex p-1 bg-neutral-50 border border-neutral-200 rounded-xl text-xs font-medium shrink-0">
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className={`px-3 py-2 sm:py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                activeCategory === 'all'
                  ? 'bg-neutral-900 text-white font-semibold shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              All ({members.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveCategory('professionals')}
              className={`px-3 py-2 sm:py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                activeCategory === 'professionals'
                  ? 'bg-neutral-900 text-white font-semibold shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Consultants ({members.filter((m) => m.category !== 'labour').length})
            </button>
            <button
              type="button"
              onClick={() => setActiveCategory('labour')}
              className={`px-3 py-2 sm:py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                activeCategory === 'labour'
                  ? 'bg-neutral-900 text-white font-semibold shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Workforce ({members.filter((m) => m.category === 'labour').length})
            </button>
          </div>
        </div>
      </div>

      {/* Awarded General Contractor Banner (if assigned) */}
      {project.awardedContractorName && (
        <div className="p-4 sm:p-5 bg-neutral-50 rounded-2xl border border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-neutral-900 text-white flex items-center justify-center shrink-0">
              <HardHat className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block">
                Primary Awarded Contractor
              </span>
              <h4 className="text-sm font-bold text-neutral-900 break-words">
                {project.awardedContractorName}
              </h4>
              <p className="text-xs text-neutral-500">
                Awarded via accepted tender proposal. Leads site execution and trade coordination.
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-neutral-900 text-white text-[11px] font-medium flex items-center gap-1 shrink-0 self-start sm:self-auto">
            <CheckCircle2 className="w-3 h-3 text-neutral-300" />
            Contract Active
          </span>
        </div>
      )}

      {/* Members Grid */}
      {filteredMembers.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-dashed border-neutral-200">
          <div className="w-10 h-10 rounded-xl bg-neutral-100 text-neutral-700 flex items-center justify-center mx-auto mb-3 border border-neutral-200">
            <Users className="w-5 h-5" />
          </div>
          <h4 className="text-sm font-semibold text-neutral-900 mb-1">No Stakeholders Found</h4>
          <p className="text-xs text-neutral-500 max-w-sm mx-auto mb-4 leading-relaxed">
            Add architects, structural engineers, or trade specialists to establish your project directory.
          </p>
          <button
            type="button"
            onClick={() => openAddModal(activeCategory === 'labour' ? 'labour' : 'professional')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-neutral-900 text-white rounded-lg text-xs font-semibold cursor-pointer"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Add Member</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMembers.map((member) => {
            const isLabour = member.category === 'labour'
            const memberPayments = projectPayments.filter((p) => p.teamMemberId === member.id)
            const totalDisbursed = memberPayments.reduce((acc, p) => acc + p.amount, 0)

            return (
              <div
                key={member.id}
                className="bg-white rounded-xl border border-neutral-200 p-5 hover:border-neutral-300 transition-colors flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded bg-neutral-100 border border-neutral-200 text-neutral-700">
                      {isLabour ? member.trade || 'Workforce' : member.role}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-neutral-50 text-neutral-600 border border-neutral-200">
                      {member.status || 'Active'}
                    </span>
                  </div>

                  <h4 className="text-sm font-bold text-neutral-900">{member.name}</h4>

                  {!isLabour && (
                    <p className="text-xs text-neutral-500 mt-1 flex items-center gap-1.5">
                      <Building className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                      <span className="truncate">{member.company || '—'}</span>
                    </p>
                  )}

                  {isLabour && member.dailyWageRate ? (
                    <div className="mt-3 p-2.5 bg-neutral-50 rounded-lg border border-neutral-200 space-y-1 text-xs">
                      <div className="flex items-center justify-between text-neutral-500 font-mono">
                        <span>Daily Rate:</span>
                        <span className="font-semibold text-neutral-900">
                          {formatCurrencyAmount(member.dailyWageRate, project.currency.code || 'INR')}/day
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-neutral-500 font-mono">
                        <span>Total Paid:</span>
                        <span className="font-semibold text-neutral-900">
                          {formatCurrencyAmount(totalDisbursed, project.currency.code || 'INR')}
                        </span>
                      </div>
                    </div>
                  ) : null}
                </div>

                {/* Contact Information */}
                {(member.email || member.phone) && (
                  <div className="pt-3 border-t border-neutral-100 space-y-1 text-xs">
                    {member.email && (
                      <a
                        href={`mailto:${member.email}`}
                        className="flex items-center gap-1.5 text-neutral-500 hover:text-neutral-900 truncate"
                      >
                        <Mail className="w-3 h-3 text-neutral-400" />
                        <span className="truncate font-mono">{member.email}</span>
                      </a>
                    )}
                    {member.phone && (
                      <a
                        href={`tel:${member.phone}`}
                        className="flex items-center gap-1.5 text-neutral-500 hover:text-neutral-900"
                      >
                        <Phone className="w-3 h-3 text-neutral-400" />
                        <span className="font-mono">{member.phone}</span>
                      </a>
                    )}
                  </div>
                )}

                {/* Card Actions */}
                <div className="pt-3 border-t border-neutral-100 flex items-center justify-between gap-2">
                  {isLabour ? (
                    <button
                      type="button"
                      onClick={() => openPaymentModal(member)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-neutral-50 hover:bg-neutral-100 text-neutral-800 border border-neutral-200 rounded-lg text-xs font-medium transition-colors cursor-pointer"
                    >
                      <CreditCard className="w-3 h-3 text-neutral-600" />
                      <span>Log Wage</span>
                    </button>
                  ) : <div />}

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(member)}
                      className="p-1.5 text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 rounded-lg transition-colors cursor-pointer"
                      title="Edit details"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setMemberToDelete(member.id)}
                      className="p-1.5 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                      title="Delete record"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Member Setup / Edit Modal */}
      {showMemberModal && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 animate-in fade-in duration-150"
          onClick={() => setShowMemberModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-neutral-200 max-w-lg w-full max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-3.5 sm:px-6 sm:pt-6 sm:pb-4 border-b border-neutral-200 shrink-0">
              <h3 className="text-base font-bold text-neutral-900">
                {editingMember ? 'Edit Stakeholder' : 'Add Team Member'}
              </h3>
              <button
                type="button"
                onClick={() => setShowMemberModal(false)}
                className="inline-flex items-center justify-center w-9 h-9 sm:w-auto sm:h-auto sm:p-1 text-neutral-400 hover:text-neutral-900 rounded-lg cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto overscroll-contain flex-1">
              <div>
                <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                  Category
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCategory('professional')
                      setRole('Principal Architect')
                    }}
                    className={`py-2 px-3 text-xs font-medium rounded-xl border text-center cursor-pointer transition-colors ${
                      category === 'professional'
                        ? 'bg-neutral-900 text-white border-neutral-900'
                        : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50'
                    }`}
                  >
                    Consultant
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCategory('contractor')
                      setRole('General Civil Contractor')
                    }}
                    className={`py-2 px-3 text-xs font-medium rounded-xl border text-center cursor-pointer transition-colors ${
                      category === 'contractor'
                        ? 'bg-neutral-900 text-white border-neutral-900'
                        : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50'
                    }`}
                  >
                    Contractor
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCategory('labour')
                      setRole('Labour / Field Specialist')
                      setDailyWageRate(950)
                      setTrade('Masonry & Brickwork')
                    }}
                    className={`py-2 px-3 text-xs font-medium rounded-xl border text-center cursor-pointer transition-colors ${
                      category === 'labour'
                        ? 'bg-neutral-900 text-white border-neutral-900'
                        : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50'
                    }`}
                  >
                    Workforce
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                  Full Name / Contact Person *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ramesh Pawar or Ar. Vikram Joshi"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                />
              </div>

              {category !== 'labour' ? (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                      Professional Role *
                    </label>
                    <select
                      value={role}
                      onChange={(e) => {
                        setRole(e.target.value)
                        if (errors.role) setErrors({})
                      }}
                      className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                    >
                      <option value="">Select a role...</option>
                      {PROFESSIONAL_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                    {errors.role && (
                      <p className="text-red-600 text-xs mt-1">{errors.role}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                      Company / Studio Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Studio Praxis Architects"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                        Construction Trade *
                      </label>
                      <select
                        value={trade}
                        onChange={(e) => setTrade(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                      >
                        {LABOUR_TRADES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                        Daily Wage Rate ({project.currency.symbol || '₹'})
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={50}
                        value={dailyWageRate}
                        onChange={(e) => setDailyWageRate(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    placeholder="+91 98220 00000"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="email@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-4 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={() => setShowMemberModal(false)}
                  className="w-full sm:w-auto px-3.5 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-xs font-medium text-neutral-600 hover:text-neutral-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold cursor-pointer transition-colors"
                >
                  Save Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Log Wage Payment Modal */}
      {showPaymentModal && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 animate-in fade-in duration-150"
          onClick={() => setShowPaymentModal(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-neutral-200 max-w-md w-full max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-3.5 sm:px-6 sm:pt-6 sm:pb-4 border-b border-neutral-200 shrink-0">
              <div className="min-w-0">
                <span className="text-[10px] uppercase font-bold tracking-wider text-neutral-500 block">
                  Disburse Wage
                </span>
                <h3 className="text-base font-bold text-neutral-900 truncate">
                  Log Wage: {showPaymentModal.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPaymentModal(null)}
                className="inline-flex items-center justify-center w-9 h-9 sm:w-auto sm:h-auto sm:p-1 text-neutral-400 hover:text-neutral-900 rounded-lg cursor-pointer shrink-0"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleRecordPayment} className="p-4 sm:p-6 space-y-4 overflow-y-auto overscroll-contain flex-1">
              <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs text-neutral-600 font-mono">
                <span>Daily Rate: </span>
                <strong className="text-neutral-900">
                  {formatCurrencyAmount(showPaymentModal.dailyWageRate || 950, project.currency.code || 'INR')}
                </strong>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                    Days Worked
                  </label>
                  <input
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={daysWorked}
                    onChange={(e) => {
                      const d = Number(e.target.value)
                      setDaysWorked(d)
                      setPaymentAmount(d * (showPaymentModal.dailyWageRate || 950))
                    }}
                    className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                    Total Amount ({project.currency.symbol || '₹'}) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs font-mono font-bold text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                    Method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                  >
                    <option value="UPI / Direct Transfer">UPI / Transfer</option>
                    <option value="Cash Disbursement">Cash</option>
                    <option value="Cheque">Cheque</option>
                    <option value="Bank NEFT / RTGS">Bank NEFT</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-900 mb-1.5">
                  Reference Note
                </label>
                <input
                  type="text"
                  placeholder="e.g. Fortnightly wage for plinth reinforcement"
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-4 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={() => setShowPaymentModal(null)}
                  className="w-full sm:w-auto px-3.5 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-xs font-medium text-neutral-600 hover:text-neutral-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-semibold cursor-pointer transition-colors"
                >
                  Record Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={memberToDelete !== null}
        title="Remove Team Member"
        message="Are you sure you want to remove this member from the project? Historical recorded payments will remain in the financial ledger."
        confirmText="Remove Member"
        isDestructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setMemberToDelete(null)}
      />
    </div>
  )
}
