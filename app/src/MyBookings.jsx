import {useEffect, useState} from 'react';

const WEEKDAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const MIN_CANCEL_REASON_LENGTH = 5;
const MAX_CANCEL_REASON_LENGTH = 200;

function validateCancelReason(rawReason) {
  if (typeof rawReason !== 'string') {
    return {error: 'Vui lòng nhập lý do hủy lịch.'};
  }
  const trimmed = rawReason.trim();
  if (trimmed.length === 0) {
    return {error: 'Vui lòng nhập lý do hủy lịch (không chỉ gồm khoảng trắng).'};
  }
  if (trimmed.length < MIN_CANCEL_REASON_LENGTH) {
    return {error: 'Lý do hủy cần ít nhất 5 ký tự thật (không tính khoảng trắng thừa).'};
  }
  if (trimmed.length > MAX_CANCEL_REASON_LENGTH) {
    return {error: 'Lý do hủy không được vượt quá 200 ký tự.'};
  }
  return {reason: trimmed};
}

function formatDate(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  const weekday = WEEKDAYS[date.getDay()];
  const dd = String(day).padStart(2, '0');
  const mm = String(month).padStart(2, '0');
  return `${weekday}, ${dd}/${mm}`;
}

export default function MyBookings({onBookRoom}) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmingId, setConfirmingId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [savingId, setSavingId] = useState(null);
  const [editStartTime, setEditStartTime] = useState('');
  const [editEndTime, setEditEndTime] = useState('');
  const [editError, setEditError] = useState('');
  const [reason, setReason] = useState('');
  const [cancelError, setCancelError] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/bookings?owner=Nam')
      .then((response) => {
        if (!response.ok) throw new Error('Không tải được danh sách lịch');
        return response.json();
      })
      .then((data) => {
        if (active) {
          setBookings(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const cancelConfirming = () => {
    setConfirmingId(null);
    setReason('');
    setCancelError('');
    setError('');
  };

  const cancelBooking = async (id) => {
    const {reason: validatedReason, error: validationError} = validateCancelReason(reason);
    if (validationError) {
      setCancelError(validationError);
      return;
    }
    setCancellingId(id);
    setCancelError('');
    setError('');
    try {
      const response = await fetch(`/api/bookings/${id}/cancel`, {
        method: 'PATCH',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify({reason: validatedReason}),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || 'Không thể hủy lịch');
      }
      setBookings((prev) => prev.filter((item) => item.id !== id));
      setConfirmingId(null);
      setReason('');
      setCancelError('');
    } catch (err) {
      setCancelError(err.message);
    } finally {
      setCancellingId(null);
    }
  };

  const startEditing = (booking) => {
    setConfirmingId(null);
    setReason('');
    setCancelError('');
    setEditingId(booking.id);
    setEditStartTime(booking.startTime);
    setEditEndTime(booking.endTime);
    setEditError('');
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditError('');
  };

  const saveTimeChange = async (event, id) => {
    event.preventDefault();
    if (!editStartTime || !editEndTime) {
      setEditError('Vui lòng chọn đầy đủ giờ bắt đầu và giờ kết thúc.');
      return;
    }
    if (editEndTime <= editStartTime) {
      setEditError('Giờ kết thúc phải sau giờ bắt đầu.');
      return;
    }
    setSavingId(id);
    setEditError('');
    try {
      const response = await fetch(`/api/bookings/${id}/reschedule`, {
        method: 'PATCH',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify({startTime: editStartTime, endTime: editEndTime}),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.error || 'Không thể đổi giờ');
      }
      setBookings((prev) =>
        prev
          .map((item) => (item.id === id ? result.booking : item))
          .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)),
      );
      setEditingId(null);
    } catch (err) {
      setEditError(err.message);
    } finally {
      setSavingId(null);
    }
  };

  if (loading) {
    return <p className="status-text">Đang tải lịch đặt phòng...</p>;
  }

  return (
    <section className="my-bookings">
      {error && <p className="error-text">{error}</p>}
      {bookings.length === 0 ? (
        <div className="empty-state">
          <p>Bạn chưa có lịch đặt phòng nào.</p>
          <button type="button" className="btn-primary" onClick={onBookRoom}>
            Đặt phòng
          </button>
        </div>
      ) : (
        <div className="booking-list">
          {bookings.map((booking) => {
            const isEditing = editingId === booking.id;
            const isConfirming = confirmingId === booking.id;

            return (
              <article key={booking.id} className="booking-card">
                <div className="booking-card-main">
                  <div className="booking-info">
                    <h2 className="booking-title">{booking.title}</h2>
                    <p className="booking-room">{booking.roomName}</p>
                    <p className="booking-time">
                      {formatDate(booking.date)} · {booking.startTime}–{booking.endTime}
                    </p>
                  </div>
                  <div className="booking-actions">
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          className="btn-primary"
                          disabled={cancellingId === booking.id}
                          onClick={() => cancelBooking(booking.id)}
                        >
                          Chắc chắn hủy
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          disabled={cancellingId === booking.id}
                          onClick={cancelConfirming}
                        >
                          Giữ lại
                        </button>
                      </>
                    ) : (
                      !isEditing && (
                        <>
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => startEditing(booking)}
                          >
                            Đổi giờ
                          </button>
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => {
                              setEditingId(null);
                              setEditError('');
                              setReason('');
                              setCancelError('');
                              setError('');
                              setConfirmingId(booking.id);
                            }}
                          >
                            Hủy lịch
                          </button>
                        </>
                      )
                    )}
                  </div>
                </div>
                {isConfirming && (
                  <div className="booking-edit-form">
                    <label>
                      Lý do hủy (5–200 ký tự)
                      <textarea
                        rows="3"
                        placeholder="Nhập lý do hủy lịch..."
                        value={reason}
                        onChange={(event) => {
                          setReason(event.target.value);
                          if (cancelError) setCancelError('');
                        }}
                      />
                    </label>
                    <p className="cancel-reason-hint">
                      Đã nhập: {reason.trim().length}/200 ký tự
                    </p>
                    {cancelError && <p className="booking-edit-error">{cancelError}</p>}
                  </div>
                )}
                {isEditing && (
                  <form className="booking-edit-form" onSubmit={(event) => saveTimeChange(event, booking.id)}>
                    <div className="booking-edit-fields">
                      <label>
                        Từ
                        <input
                          type="time"
                          value={editStartTime}
                          onChange={(event) => setEditStartTime(event.target.value)}
                        />
                      </label>
                      <label>
                        Đến
                        <input
                          type="time"
                          value={editEndTime}
                          onChange={(event) => setEditEndTime(event.target.value)}
                        />
                      </label>
                    </div>
                    {editError && <p className="booking-edit-error">{editError}</p>}
                    <div className="booking-edit-actions">
                      <button type="submit" className="btn-primary" disabled={savingId === booking.id}>
                        Lưu giờ
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        disabled={savingId === booking.id}
                        onClick={cancelEditing}
                      >
                        Đóng
                      </button>
                    </div>
                  </form>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
