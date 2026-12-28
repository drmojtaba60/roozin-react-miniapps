using Madar.Domain;
namespace Madar.Application;

public interface IAppointments
{
    List<Appointment> List(long owner, DateOnly from, DateOnly until);
    Appointment Save(long owner, AppointmentInput input, long? id = null, int version = 0);
    void Delete(long owner, long id, int version);
}
