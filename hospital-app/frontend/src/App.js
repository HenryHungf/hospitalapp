import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  Calendar,
  Clock,
  User,
  FileX,
  Plus,
  Search,
  CheckCircle,
  AlertCircle,
  Activity,
  CalendarDays,
  Stethoscope,
  Save,
} from "lucide-react";

const MedicalAppointmentSystem = () => {
  // Views & roles
  const [currentView, setCurrentView] = useState("dashboard");
  const [userRole, setUserRole] = useState("patient"); // patient, doctor, admin

  // Data states
  const [appointments, setAppointments] = useState([]);
  const [selectedAppointment, setSelectedAppointment] = useState(null);

  // Medical record (modal) state – avoid hooks inside conditional renders
  const [recordForm, setRecordForm] = useState({
    diagnosis: "",
    prescription: "",
  });

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");

  // Booking form state
  const [formData, setFormData] = useState({
    patientName: "",
    phone: "",
    email: "",
    address: "",
    birthDate: "",
    gender: "",
    department: "",
    doctor: "",
    date: "",
    time: "",
    symptoms: "",
  });

  // Departments (static for demo)
  const [departments] = useState([
    {
      id: "tim-mach",
      name: "Tim mạch",
      doctors: ["TS.BS Trần Văn Bình", "PGS.TS Lê Văn Dũng"],
    },
    {
      id: "noi-khoa",
      name: "Nội khoa",
      doctors: ["BS Phạm Thị Cúc", "BS Nguyễn Văn Em"],
    },
    {
      id: "ngoai-khoa",
      name: "Ngoại khoa",
      doctors: ["PGS.TS Hoàng Văn Giang", "BS Vũ Thị Hà"],
    },
    {
      id: "san-phu-khoa",
      name: "Sản phụ khoa",
      doctors: ["BS Đặng Thị Lan", "BS Trương Văn Minh"],
    },
    {
      id: "nhi-khoa",
      name: "Nhi khoa",
      doctors: ["BS Phan Thị Nga", "BS Lý Văn Phong"],
    },
    {
      id: "mat",
      name: "Mắt",
      doctors: ["BS Đỗ Văn Quang", "BS Bùi Thị Sương"],
    },
  ]);

  // --- API base ---
  const API = "http://localhost:5000";

  // Fetch appointments from backend on first load
  useEffect(() => {
    axios
      .get(`${API}/appointments`)
      .then((res) => setAppointments(res.data))
      .catch((err) => console.error("[GET /appointments]", err));
  }, []);

  // When opening a record, seed the modal form from appointment
  useEffect(() => {
    if (selectedAppointment) {
      setRecordForm({
        diagnosis: selectedAppointment.diagnosis || "",
        prescription: selectedAppointment.prescription || "",
      });
    }
  }, [selectedAppointment]);

  // --- Helpers ---
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "pending":
        return "text-yellow-600 bg-yellow-50";
      case "confirmed":
        return "text-blue-600 bg-blue-50";
      case "waiting":
        return "text-orange-600 bg-orange-50";
      case "examining":
        return "text-purple-600 bg-purple-50";
      case "completed":
        return "text-green-600 bg-green-50";
      case "cancelled":
        return "text-red-600 bg-red-50";
      default:
        return "text-gray-600 bg-gray-50";
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case "pending":
        return "Chờ xác nhận";
      case "confirmed":
        return "Đã xác nhận";
      case "waiting":
        return "Chờ khám";
      case "examining":
        return "Đang khám";
      case "completed":
        return "Hoàn thành";
      case "cancelled":
        return "Đã hủy";
      default:
        return "Không xác định";
    }
  };

  // Create booking -> POST /appointments
  const handleSubmitAppointment = (e) => {
    e.preventDefault();

    const deptName =
      departments.find((d) => d.id === formData.department)?.name || "";

    // Tạo patientId đơn giản (có thể cải tiến bằng logic backend):
    const patientId = `BN${Date.now().toString().slice(-6)}`;

    const payload = {
      patientName: formData.patientName,
      patientId,
      phone: formData.phone,
      department: deptName,
      doctor: formData.doctor,
      date: formData.date,
      time: formData.time,
      symptoms: formData.symptoms,
    };

    axios
      .post(`${API}/appointments`, payload)
      .then((res) => {
        setAppointments((prev) => [...prev, res.data]);
        // Reset form
        setFormData({
          patientName: "",
          phone: "",
          email: "",
          address: "",
          birthDate: "",
          gender: "",
          department: "",
          doctor: "",
          date: "",
          time: "",
          symptoms: "",
        });
        alert("Đăng ký khám bệnh thành công!");
        setCurrentView("appointments");
      })
      .catch((err) => console.error("[POST /appointments]", err));
  };

  // Update status -> PUT /appointments/:id/status
  const updateAppointmentStatus = (id, status) => {
    axios
      .put(`${API}/appointments/${id}/status`, { status })
      .then(() => {
        setAppointments((prev) =>
          prev.map((apt) => (apt.id === id ? { ...apt, status } : apt))
        );
      })
      .catch((err) => console.error("[PUT /appointments/:id/status]", err));
  };

  // Save record -> PUT /appointments/:id/record
  const updateMedicalRecord = (id, diagnosis, prescription) => {
    axios
      .put(`${API}/appointments/${id}/record`, { diagnosis, prescription })
      .then(() => {
        setAppointments((prev) =>
          prev.map((apt) =>
            apt.id === id
              ? { ...apt, diagnosis, prescription, status: "completed" }
              : apt
          )
        );
        setSelectedAppointment(null);
        alert("Cập nhật hồ sơ khám bệnh thành công!");
      })
      .catch((err) => console.error("[PUT /appointments/:id/record]", err));
  };

  // Filters
  const filteredAppointments = appointments.filter((apt) => {
    const matchesSearch =
      apt.patientName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      apt.patientId?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterStatus === "all" || apt.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  // Stats
  const todayStr = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
  const stats = {
    totalAppointments: appointments.length,
    todayAppointments: appointments.filter((apt) => apt.date === todayStr)
      .length,
    completedToday: appointments.filter(
      (apt) => apt.date === todayStr && apt.status === "completed"
    ).length,
    pendingAppointments: appointments.filter((apt) => apt.status === "pending")
      .length,
  };

  // --- Renders ---
  const renderDashboard = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow border-l-4 border-blue-500">
          <div className="flex items-center">
            <CalendarDays className="h-8 w-8 text-blue-500" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Tổng lịch hẹn</p>
              <p className="text-2xl font-bold text-gray-900">
                {stats.totalAppointments}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow border-l-4 border-green-500">
          <div className="flex items-center">
            <Clock className="h-8 w-8 text-green-500" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Hôm nay</p>
              <p className="text-2xl font-bold text-gray-900">
                {stats.todayAppointments}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow border-l-4 border-purple-500">
          <div className="flex items-center">
            <CheckCircle className="h-8 w-8 text-purple-500" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">
                Hoàn thành hôm nay
              </p>
              <p className="text-2xl font-bold text-gray-900">
                {stats.completedToday}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow border-l-4 border-yellow-500">
          <div className="flex items-center">
            <AlertCircle className="h-8 w-8 text-yellow-500" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Chờ xác nhận</p>
              <p className="text-2xl font-bold text-gray-900">
                {stats.pendingAppointments}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Lịch hẹn hôm nay
          </h3>
          <div className="space-y-3">
            {appointments
              .filter((apt) => apt.date === todayStr)
              .map((apt) => (
                <div
                  key={apt.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div>
                    <p className="font-medium text-gray-900">
                      {apt.patientName}
                    </p>
                    <p className="text-sm text-gray-600">
                      {apt.time} - {apt.department}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                      apt.status
                    )}`}
                  >
                    {getStatusText(apt.status)}
                  </span>
                </div>
              ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Các khoa khám
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {departments.map((dept) => (
              <div key={dept.id} className="p-3 bg-blue-50 rounded-lg">
                <p className="font-medium text-blue-900">{dept.name}</p>
                <p className="text-sm text-blue-700">
                  {dept.doctors.length} bác sĩ
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const renderBookingForm = () => (
    <div className="max-w-2xl mx-auto bg-white p-8 rounded-lg shadow">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">
        Đăng ký khám bệnh
      </h2>

      <form onSubmit={handleSubmitAppointment} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Họ và tên *
            </label>
            <input
              type="text"
              name="patientName"
              value={formData.patientName}
              onChange={handleInputChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Nhập họ và tên"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Số điện thoại *
            </label>
            <input
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleInputChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="0901234567"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="email@example.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Ngày sinh
            </label>
            <input
              type="date"
              name="birthDate"
              value={formData.birthDate}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Giới tính
            </label>
            <select
              name="gender"
              value={formData.gender}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Chọn giới tính</option>
              <option value="male">Nam</option>
              <option value="female">Nữ</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Khoa khám *
            </label>
            <select
              name="department"
              value={formData.department}
              onChange={handleInputChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Chọn khoa khám</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Bác sĩ
            </label>
            <select
              name="doctor"
              value={formData.doctor}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={!formData.department}
            >
              <option value="">Chọn bác sĩ</option>
              {formData.department &&
                departments
                  .find((d) => d.id === formData.department)
                  ?.doctors.map((doctor, index) => (
                    <option key={index} value={doctor}>
                      {doctor}
                    </option>
                  ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Ngày khám *
            </label>
            <input
              type="date"
              name="date"
              value={formData.date}
              onChange={handleInputChange}
              required
              min={new Date().toISOString().split("T")[0]}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Giờ khám *
            </label>
            <select
              name="time"
              value={formData.time}
              onChange={handleInputChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Chọn giờ khám</option>
              {[
                "08:00",
                "08:30",
                "09:00",
                "09:30",
                "10:00",
                "10:30",
                "14:00",
                "14:30",
                "15:00",
                "15:30",
                "16:00",
              ].map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Địa chỉ
          </label>
          <textarea
            name="address"
            value={formData.address}
            onChange={handleInputChange}
            rows={2}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Nhập địa chỉ"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Triệu chứng/Lý do khám *
          </label>
          <textarea
            name="symptoms"
            value={formData.symptoms}
            onChange={handleInputChange}
            required
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Mô tả triệu chứng hoặc lý do cần khám bệnh"
          />
        </div>

        <button
          type="submit"
          className="w-full bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
        >
          Đăng ký khám bệnh
        </button>
      </form>
    </div>
  );

  const renderAppointmentsList = () => (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold text-gray-900">Quản lý lịch hẹn</h2>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <input
              type="text"
              placeholder="Tìm kiếm bệnh nhân..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 w-full sm:w-64"
            />
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="pending">Chờ xác nhận</option>
            <option value="confirmed">Đã xác nhận</option>
            <option value="waiting">Chờ khám</option>
            <option value="examining">Đang khám</option>
            <option value="completed">Hoàn thành</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Bệnh nhân
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Khoa/Bác sĩ
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Ngày/Giờ
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Trạng thái
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredAppointments.map((appointment) => (
                <tr key={appointment.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {appointment.patientName}
                      </div>
                      <div className="text-sm text-gray-500">
                        {appointment.patientId} • {appointment.phone}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {appointment.department}
                      </div>
                      <div className="text-sm text-gray-500">
                        {appointment.doctor}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {appointment.date
                        ? new Date(appointment.date).toLocaleDateString("vi-VN")
                        : ""}
                    </div>
                    <div className="text-sm text-gray-500">
                      {appointment.time}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(
                        appointment.status
                      )}`}
                    >
                      {getStatusText(appointment.status)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex space-x-2">
                      <button
                        onClick={() => setSelectedAppointment(appointment)}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        {/* Eye icon replaced by Calendar for simplicity */}
                        <Calendar className="h-5 w-5" />
                      </button>
                      {appointment.status === "pending" && (
                        <button
                          onClick={() =>
                            updateAppointmentStatus(appointment.id, "confirmed")
                          }
                          className="text-green-600 hover:text-green-900"
                        >
                          <CheckCircle className="h-5 w-5" />
                        </button>
                      )}
                      {appointment.status === "confirmed" && (
                        <button
                          onClick={() =>
                            updateAppointmentStatus(appointment.id, "waiting")
                          }
                          className="text-orange-600 hover:text-orange-900"
                        >
                          <Clock className="h-5 w-5" />
                        </button>
                      )}
                      {appointment.status === "waiting" && (
                        <button
                          onClick={() =>
                            updateAppointmentStatus(appointment.id, "examining")
                          }
                          className="text-purple-600 hover:text-purple-900"
                        >
                          <Stethoscope className="h-5 w-5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderMedicalRecord = () => {
    if (!selectedAppointment) return null;

    const handleSaveMedicalRecord = () => {
      updateMedicalRecord(
        selectedAppointment.id,
        recordForm.diagnosis,
        recordForm.prescription
      );
    };

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
          <div className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">
                Hồ sơ khám bệnh
              </h2>
              <button
                onClick={() => setSelectedAppointment(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <FileX className="h-6 w-6" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  Thông tin bệnh nhân
                </h3>
                <div className="space-y-2">
                  <div className="flex">
                    <span className="font-medium text-gray-700 w-24">Tên:</span>
                    <span className="text-gray-900">
                      {selectedAppointment.patientName}
                    </span>
                  </div>
                  <div className="flex">
                    <span className="font-medium text-gray-700 w-24">
                      Mã BN:
                    </span>
                    <span className="text-gray-900">
                      {selectedAppointment.patientId}
                    </span>
                  </div>
                  <div className="flex">
                    <span className="font-medium text-gray-700 w-24">SĐT:</span>
                    <span className="text-gray-900">
                      {selectedAppointment.phone}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  Thông tin khám
                </h3>
                <div className="space-y-2">
                  <div className="flex">
                    <span className="font-medium text-gray-700 w-24">
                      Khoa:
                    </span>
                    <span className="text-gray-900">
                      {selectedAppointment.department}
                    </span>
                  </div>
                  <div className="flex">
                    <span className="font-medium text-gray-700 w-24">
                      Bác sĩ:
                    </span>
                    <span className="text-gray-900">
                      {selectedAppointment.doctor}
                    </span>
                  </div>
                  <div className="flex">
                    <span className="font-medium text-gray-700 w-24">
                      Ngày:
                    </span>
                    <span className="text-gray-900">
                      {selectedAppointment.date
                        ? new Date(selectedAppointment.date).toLocaleDateString(
                            "vi-VN"
                          )
                        : ""}{" "}
                      {selectedAppointment.time}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3">
                  Triệu chứng
                </h3>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-gray-900">
                    {selectedAppointment.symptoms}
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-lg font-semibold text-gray-900 mb-3">
                  Chẩn đoán
                </label>
                <textarea
                  value={recordForm.diagnosis}
                  onChange={(e) =>
                    setRecordForm((p) => ({ ...p, diagnosis: e.target.value }))
                  }
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Nhập chẩn đoán..."
                />
              </div>

              <div>
                <label className="block text-lg font-semibold text-gray-900 mb-3">
                  Đơn thuốc
                </label>
                <textarea
                  value={recordForm.prescription}
                  onChange={(e) =>
                    setRecordForm((p) => ({
                      ...p,
                      prescription: e.target.value,
                    }))
                  }
                  rows={6}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Tên thuốc - Liều lượng - Cách dùng - Số lượng"
                />
              </div>
            </div>

            <div className="flex justify-end space-x-4 mt-8 pt-6 border-t">
              <button
                onClick={() => setSelectedAppointment(null)}
                className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                Hủy
              </button>
              <button
                onClick={handleSaveMedicalRecord}
                className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 flex items-center space-x-2"
              >
                <Save className="h-5 w-5" />
                <span>Lưu hồ sơ</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderNavigation = () => (
    <nav className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Activity className="h-8 w-8 text-blue-600" />
            <span className="ml-2 text-xl font-bold text-gray-900">
              MediCare System
            </span>
          </div>

          <div className="flex items-center space-x-8">
            <button
              onClick={() => setCurrentView("dashboard")}
              className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium ${
                currentView === "dashboard"
                  ? "text-blue-600 bg-blue-50"
                  : "text-gray-700 hover:text-blue-600 hover:bg-gray-50"
              }`}
            >
              <Activity className="h-5 w-5" />
              <span>Dashboard</span>
            </button>

            <button
              onClick={() => setCurrentView("booking")}
              className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium ${
                currentView === "booking"
                  ? "text-blue-600 bg-blue-50"
                  : "text-gray-700 hover:text-blue-600 hover:bg-gray-50"
              }`}
            >
              <Plus className="h-5 w-5" />
              <span>Đăng ký khám</span>
            </button>

            <button
              onClick={() => setCurrentView("appointments")}
              className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium ${
                currentView === "appointments"
                  ? "text-blue-600 bg-blue-50"
                  : "text-gray-700 hover:text-blue-600 hover:bg-gray-50"
              }`}
            >
              <Calendar className="h-5 w-5" />
              <span>Quản lý lịch hẹn</span>
            </button>

            <div className="flex items-center space-x-2">
              <User className="h-5 w-5 text-gray-600" />
              <select
                value={userRole}
                onChange={(e) => setUserRole(e.target.value)}
                className="border border-gray-300 rounded-md px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="patient">Bệnh nhân</option>
                <option value="doctor">Bác sĩ</option>
                <option value="admin">Quản trị viên</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );

  const renderContent = () => {
    switch (currentView) {
      case "dashboard":
        return renderDashboard();
      case "booking":
        return renderBookingForm();
      case "appointments":
        return renderAppointmentsList();
      default:
        return renderDashboard();
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {renderNavigation()}
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">{renderContent()}</div>
      </main>
      {selectedAppointment && renderMedicalRecord()}
      <footer className="bg-white border-t mt-12">
        <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-2">
              <Activity className="h-6 w-6 text-blue-600" />
              <span className="text-gray-900 font-medium">MediCare System</span>
            </div>
            <p className="text-sm text-gray-600">
              © 2025 Hệ thống quản lý khám chữa bệnh
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default MedicalAppointmentSystem;
