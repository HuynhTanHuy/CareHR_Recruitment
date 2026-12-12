import { useNavigate } from '@tanstack/react-router'
import { CalendarOutlined, ClockCircleOutlined, EnvironmentOutlined, FileTextOutlined, MedicineBoxOutlined, RightOutlined, SafetyCertificateOutlined, UserOutlined } from '@ant-design/icons'
import { Alert, Button, Card, Tag, Typography } from 'antd'
import { useCallback, useEffect, useState } from 'react'
import { ExamApiError, examGet, examPost, getExamDeviceKey, getExamToken, setExamToken } from '@/api/client'
import type { RecruitmentExamCandidateSession } from '@/models/exam'
import { formatDisplayDateTime, formatDisplayTime } from '@/utils/datetime'

export function LobbyPage() {
  const navigate = useNavigate()
  const [session, setSession] = useState<RecruitmentExamCandidateSession | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!getExamToken()) { await navigate({ to: '/' }); return }
    try {
      const data = await examGet<RecruitmentExamCandidateSession>('/api/public/exam/session', { deviceKey: getExamDeviceKey() })
      setSession(data)
      setError(null)
    } catch (err) {
      if (err instanceof ExamApiError && err.status === 401) {
        setExamToken(null)
        await navigate({ to: '/' })
        return
      }
      setError(err instanceof Error ? err.message : 'Không tải được thông tin kỳ thi.')
    }
  }, [navigate])

  useEffect(() => {
    void load()
    const timer = window.setInterval(() => void load(), 15000)
    return () => window.clearInterval(timer)
  }, [load])

  if (!session) return <div className="exam-body">{error ? <Alert type="error" showIcon message={error} /> : <Typography.Text>Đang tải…</Typography.Text>}</div>

  const inProgress = !!session.attemptId && !session.submitted && session.attemptStatus === 0
  const beforeStart = !!session.clock.sessionStartAt && new Date(session.clock.serverNow).getTime() < new Date(session.clock.sessionStartAt).getTime()
  const status = session.absenceConfirmed ? 'Vắng thi' : session.submitted ? (session.attemptStatus === 2 ? 'Hết giờ, đã nộp bài' : 'Đã nộp bài') : inProgress ? 'Đang làm bài' : session.clock.canStart ? 'Sẵn sàng dự thi' : beforeStart ? 'Chưa đến giờ thi' : 'Chưa thể dự thi'
  const formLabel = session.formCode === 'ComputerBased' ? 'Trắc nghiệm trên máy tính' : session.formCode || '—'

  return (
    <div>
      <header className="exam-header lobby-header">
        <div className="lobby-header-inner">
          <div className="lobby-brand"><span className="lobby-brand-icon"><MedicineBoxOutlined /></span><div><strong>{session.hospitalName}</strong><div>Hệ thống thi tuyển trực tuyến</div></div></div>
          <Button className="lobby-logout" type="text" onClick={() => { setExamToken(null); void navigate({ to: '/' }) }}>Đăng xuất</Button>
        </div>
      </header>
      <main className="lobby-main">
        <div className="lobby-heading"><div><div className="lobby-eyebrow">PHÒNG THI TRỰC TUYẾN</div><Typography.Title level={2}>{session.roundName}</Typography.Title><Typography.Text type="secondary">{session.batchName || '—'}</Typography.Text></div><Tag className="lobby-status" color={session.absenceConfirmed ? 'default' : inProgress ? 'processing' : session.submitted ? 'success' : 'blue'}>{status}</Tag></div>
        <div className="lobby-layout"><div className="lobby-content">
        <Card title={<span className="lobby-card-title"><UserOutlined /> Thông tin thí sinh</span>} className="lobby-card">
          <div className="lobby-details">
            <div><span>Họ và tên</span><strong>{session.candidateFullName}</strong></div>
            <div><span>Mã hồ sơ</span><strong>{session.trackingCode || '—'}</strong></div>
            <div><span>Chức vụ tuyển dụng</span><strong>{session.dutyTitle || '—'}</strong></div>
            <div><span>Vị trí việc làm</span><strong>{session.jobPositionName || session.positionTitle || '—'}</strong></div>
            <div><span>Hình thức thi</span><strong>{formLabel}</strong></div>
            <div><span>Trạng thái tham gia</span><Tag color={session.absenceConfirmed ? 'default' : inProgress ? 'processing' : session.submitted ? 'success' : 'blue'}>{status}</Tag></div>
          </div>
        </Card>
        <Card title={<span className="lobby-card-title"><FileTextOutlined /> Thông tin bài thi</span>} className="lobby-card">
          <div className="lobby-metrics">
            <div><span>Số câu hỏi</span><strong>{session.questionCount} câu</strong></div>
            <div><span>Thời gian làm bài</span><strong>{session.durationMinutes} phút</strong></div>
            <div><span>Phòng thi</span><strong>{session.roomName || '—'}</strong></div>
          </div>
        </Card>
        <Card title={<span className="lobby-card-title"><SafetyCertificateOutlined /> Quy định khi làm bài</span>} className="lobby-card lobby-rules">
          <ol><li>Chỉ được làm bài trên thiết bị đã được giám thị phân công.</li><li>Không được mở tab khác hoặc sử dụng phần mềm hỗ trợ.</li><li>Thời gian làm bài được tính theo hệ thống.</li><li>Bài thi sẽ tự động nộp khi hết thời gian.</li><li>Nếu gặp sự cố, báo ngay giám thị.</li></ol>
          {session.candidateGuide && <Typography.Paragraph className="exam-spacer" style={{ whiteSpace: 'pre-wrap' }}>{session.candidateGuide}</Typography.Paragraph>}
        </Card>
        </div><aside className="lobby-aside">
          <Card className="lobby-card lobby-session-card" title={<span className="lobby-card-title"><CalendarOutlined /> Lịch dự thi</span>}>
            <div className="lobby-session-name">{session.sessionName || '—'}</div>
            <div className="lobby-session-row"><CalendarOutlined /><div><span>Ngày thi</span><strong>{formatDisplayDateTime(session.clock.sessionStartAt).split(' ').slice(1).join(' ') || '—'}</strong></div></div>
            <div className="lobby-session-row"><ClockCircleOutlined /><div><span>Thời gian</span><strong>{formatDisplayTime(session.clock.sessionStartAt) || '—'} – {formatDisplayTime(session.clock.sessionEndAt) || '—'}</strong></div></div>
            {session.selectionLocation && <div className="lobby-session-row"><EnvironmentOutlined /><div><span>Địa điểm tổ chức</span><strong>{session.selectionLocation}</strong></div></div>}
            <div className="lobby-action">
              <Button type="primary" size="large" disabled={session.absenceConfirmed || session.submitted || (!inProgress && !session.clock.canStart)} loading={loading} onClick={async () => {
                if (inProgress) { await navigate({ to: '/take' }); return }
                setLoading(true); setError(null)
                try { await examPost('/api/public/exam/start', { deviceKey: getExamDeviceKey() }); await navigate({ to: '/take' }) }
                catch (err) { setError(err instanceof Error ? err.message : 'Không bắt đầu được bài thi.') }
                finally { setLoading(false) }
              }}>{inProgress ? 'Tiếp tục làm bài' : 'Bắt đầu làm bài'} <RightOutlined /></Button>
              {!inProgress && !session.submitted && !session.absenceConfirmed && !session.clock.canStart && <Typography.Text type="secondary">{beforeStart ? `Bài thi được mở từ ${formatDisplayTime(session.clock.sessionStartAt)}` : session.clock.blockReason}</Typography.Text>}
            </div>
          {error && <Alert className="exam-spacer" type="error" showIcon message={error} />}
          </Card>
        </aside></div>
      </main>
    </div>
  )
}
