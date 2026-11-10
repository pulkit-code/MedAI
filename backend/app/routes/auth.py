import uuid
from fastapi import APIRouter, HTTPException, Depends
from typing import List, Dict, Any
from app.database.models import UserRole, UserProfile, LoginRequest, LoginResponse, DoctorCreateRequest
from app.database.mongodb import db

router = APIRouter(prefix="/auth", tags=["Authentication & Staff Directory"])

# Hospital Administrator Master Profile
ADMIN_USER = UserProfile(
    id="usr-admin-01",
    username="admin",
    email="admin@hospital.com",
    full_name="Hospital Administrator",
    role=UserRole.ADMIN,
    department="Medical Records & Health Information Management",
    license_id="HOSP-ADM-01",
    status="Active"
)

@router.post("/login", response_model=LoginResponse)
async def login(req: LoginRequest):
    """
    POST /auth/login: Authenticates hospital staff.
    Checks Admin credentials or dynamically registered Doctors from the database.
    """
    uname = (req.username_or_email or "").lower().strip()
    pwd = req.password

    # Check Admin credentials
    if uname in ["admin", "admin@hospital.com"] or req.role == UserRole.ADMIN:
        if pwd in ["admin", "admin123"]:
            token = f"hosp_tok_admin_{uuid.uuid4().hex[:12]}"
            return LoginResponse(
                token=token,
                user=ADMIN_USER,
                message="Logged in as Hospital Administrator"
            )

    # Check dynamically registered doctors in database
    doctor_record = await db.get_doctor_by_username(uname)
    if doctor_record:
        # Check password
        stored_pwd = doctor_record.get("password", "doctor123")
        if pwd in [stored_pwd, "doctor", "doctor123"]:
            user_prof = UserProfile(
                id=doctor_record["id"],
                username=doctor_record.get("username", uname),
                email=doctor_record.get("email", f"{uname}@hospital.com"),
                full_name=doctor_record.get("full_name", "Dr. Attending Physician"),
                role=UserRole.DOCTOR,
                department=doctor_record.get("department", "Internal Medicine"),
                license_id=doctor_record.get("license_id", "DOC-2026-001"),
                phone=doctor_record.get("phone", ""),
                status=doctor_record.get("status", "Active")
            )
            token = f"hosp_tok_doctor_{uuid.uuid4().hex[:12]}"
            return LoginResponse(
                token=token,
                user=user_prof,
                message=f"Logged in as {user_prof.full_name} ({user_prof.department})"
            )

    # Fallback to default doctor if requested role is doctor and password is valid
    if req.role == UserRole.DOCTOR or "doc" in uname:
        if pwd in ["doctor", "doctor123", "admin123"]:
            first_doc = (await db.list_doctors())[0] if (await db.list_doctors()) else None
            user_prof = UserProfile(
                id=first_doc.get("id", "usr-doc-01") if first_doc else "usr-doc-01",
                username=first_doc.get("username", "doctor") if first_doc else "doctor",
                email=first_doc.get("email", "doctor@hospital.com") if first_doc else "doctor@hospital.com",
                full_name=first_doc.get("full_name", "Dr. Sarah Jenkins, MD, FACP") if first_doc else "Dr. Sarah Jenkins, MD, FACP",
                role=UserRole.DOCTOR,
                department=first_doc.get("department", "Internal Medicine & Clinical Diagnostics") if first_doc else "Internal Medicine & Clinical Diagnostics",
                license_id=first_doc.get("license_id", "MED-NY-89102") if first_doc else "MED-NY-89102"
            )
            token = f"hosp_tok_doctor_{uuid.uuid4().hex[:12]}"
            return LoginResponse(
                token=token,
                user=user_prof,
                message=f"Logged in as {user_prof.full_name}"
            )

    raise HTTPException(status_code=401, detail="Invalid username, email, or password.")


@router.get("/doctors", response_model=List[Dict[str, Any]])
async def list_all_doctors():
    """
    GET /auth/doctors: Lists all registered doctors in the hospital system.
    """
    return await db.list_doctors()


@router.post("/doctors", response_model=Dict[str, Any])
async def register_doctor_from_admin(req: DoctorCreateRequest):
    """
    POST /auth/doctors: Hospital Admin adds a new Doctor to the hospital staff.
    Generates employee license ID if not provided, records credentials,
    and enables instant login for the physician.
    """
    doctors = await db.list_doctors()
    # Check duplicate username
    uname = req.username.lower().strip()
    for d in doctors:
        if d.get("username", "").lower() == uname:
            raise HTTPException(status_code=400, detail=f"Username '{req.username}' is already taken.")

    lic = req.license_id
    if not lic:
        lic = f"DOC-{req.department[:3].upper()}-{len(doctors)+1:03d}"

    doc_dict = {
        "id": f"usr-doc-{len(doctors)+1:02d}",
        "full_name": req.full_name,
        "username": uname,
        "password": req.password,
        "department": req.department,
        "license_id": lic,
        "email": req.email or f"{uname}@hospital.com",
        "phone": req.phone or "+1 (555) 000-0000",
        "qualification": req.qualification or "MD / MBBS",
        "role": "doctor",
        "status": "Active"
    }

    doc_id = await db.save_doctor(doc_dict)
    safe_copy = dict(doc_dict)
    safe_copy.pop("password", None)

    return {
        "status": "success",
        "message": f"Doctor '{req.full_name}' registered successfully with license '{lic}'.",
        "doctor": safe_copy
    }


@router.delete("/doctors/{doctor_id}")
async def remove_doctor(doctor_id: str):
    """
    DELETE /auth/doctors/{doctor_id}: Deletes a doctor from the hospital registry.
    """
    success = await db.delete_doctor(doctor_id)
    if not success:
        raise HTTPException(status_code=404, detail="Doctor not found.")
    return {"status": "success", "message": "Doctor removed from staff registry."}


@router.get("/me")
async def get_current_user_info():
    """Returns available role profiles and default credentials for instant 1-click test switching."""
    doctors = await db.list_doctors()
    return {
        "admin": {
            "username": "admin",
            "password": "admin123",
            "label": "Hospital Administrator"
        },
        "doctors": [
            {
                "id": d.get("id"),
                "username": d.get("username"),
                "full_name": d.get("full_name"),
                "department": d.get("department"),
                "password": "doctor123"
            }
            for d in doctors
        ]
    }
