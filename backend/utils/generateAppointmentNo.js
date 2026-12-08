const generateAppointmentNo = () => {
  const prefix = "APT";
  const random = Math.floor(100000 + Math.random() * 900000);
  return `${prefix}-${random}`;
};

module.exports = generateAppointmentNo;
