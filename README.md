# TripCS

여행 계획을 만들고 관리할 수 있는 웹 서비스 프로젝트입니다.

실제 배포와 서비스 운영을 목표로 개발하며,
백엔드부터 데이터베이스, 인증, 프론트엔드, 테스트, 배포까지 단계적으로 구현합니다.

---

## Project Goal

단순한 CRUD 연습 프로젝트가 아니라 실제 사용 가능한 여행 계획 서비스 구축을 목표로 합니다.

### 주요 목표

- 사용자 회원가입 및 로그인
- JWT 기반 인증
- 여행 생성 및 관리
- 여행 일정 관리
- 사용자별 데이터 권한 관리
- PostgreSQL 기반 데이터 저장
- 프론트엔드 연동
- 테스트 작성
- Docker 환경 구성
- 실제 온라인 배포

---

## 🛠️ Tech Stack

### Backend
- Python
- FastAPI
- SQLAlchemy
- Pydantic
- Uvicorn

### Database
- PostgreSQL
- Alembic

### Authentication
- bcrypt
- JWT
- python-jose

### Email
- Gmail SMTP
- SMTP SSL

---

## 📁 Project Structure

```text
trip_planner/
│
├── backend/
│   ├── dependencies/
│   │   └── auth.py
│   │
│   ├── routers/
│   │   ├── auth.py
│   │   ├── user.py
│   │   └── trip.py
│   │
│   ├── schemas/
│   │   ├── auth.py
│   │   ├── user.py
│   │   └── trip.py
│   │
│   ├── services/
│   │   ├── auth.py
│   │   ├── user.py
│   │   ├── email.py
│   │   └── email_verification.py
│   │
│   ├── database.py
│   ├── models.py
│   └── main.py
│
├── alembic/
│
├── .env
├── .gitignore
├── README.md
└── requirements.txt
```



# DAY 1 프로젝트 초기 세팅 및 PostgreSQL 연결

## 배운내용
- PostgreSQL 설치 및 DB 생성
- PostgreSQL Driver 설정
- SQLAlchemy 연결 및 Model 생성
- Alembic Migration 생성 및 적용


## 패키지 설치

```
pip install fastapi uvicorn sqlalchemy psycopg2-binary python-dotenv alembic
```

## 패키지 역할
- FastAPI : API 서버 구축
- Uvicorn : FastAPI 실행 서버
- SQLAlchemy : 파이썬에서 DB 사용
- psycopg2-binary : PostgreSQL 연결
- python-dotenv : 환경변수 관리
- ALembic : DB Migration 관리


# Day 2 회원 가입 및 로그인 

## 배운내용

- 회원가입 API 구현
- 비밀번호 bcrypt 해싱
- 이메일 인증 시스템 구현
- 이메일 인증번호 생성 및 검증
- Gmail SMTP를 이용한 인증 메일 발송
- PostgreSQL 이메일 인증 데이터 저장
- JWT 기반 로그인 구현
- JWT Access Token 발급
- JWT를 이용한 사용자 인증
- FastAPI Dependency를 이용한 로그인 사용자 확인
- 사용자별 API 접근 권한 처리
- `.env`를 이용한 비밀정보 관리


## 1. 회원가입 구현

사용자가 이메일 + 비번을 입력하여 계정을 생성할 수 있게 회원가입 API 구현


회원가입 과정:

```text
이메일 + 비밀번호
        ↓
기존 이메일 확인
        ↓
비밀번호 bcrypt 해싱
        ↓
users 테이블에 사용자 생성
        ↓
이메일 인증번호 생성
        ↓
인증번호 이메일 발송
```

## 2. 비밀번호 암호화

사용자의 비밀번호를 데이터베이스에 평문으로 저장하지 않고 `bcrypt`를 이용하여 해싱했습니다.

```python
def hash_password(password: str) -> str:
    password_bytes = password.encode("utf-8")

    if len(password_bytes) > 72:
        raise ValueError("Password must be 72 bytes or less")

    return bcrypt.hashpw(
        password_bytes,
        bcrypt.gensalt()
    ).decode("utf-8")
```

로그인할 때는 저장된 해시와 사용자가 입력한 비밀번호를 비교합니다.

```python
bcrypt.checkpw(
    password.encode("utf-8"),
    password_hash.encode("utf-8"),
)
```

## 3. 이메일 인증

회원가입 후 이메일 인증번호를 발송하도록 구현했습니다.

인증번호는 별도의 `email_verifications` 테이블에 저장합니다.

```text
users
│
├── id
├── email
├── password_hash
├── email_verified
└── created_at

email_verifications
│
├── id
├── user_id
├── code_hash
├── expires_at
├── verified_at
└── created_at
```

인증번호는 원본을 그대로 DB에 저장하지 않고 해시하여 저장합니다.

인증 API:

```text
POST /auth/verify-email
```

요청 데이터:

```json
{
    "email": "example@gmail.com",
    "code": "123456"
}
```

인증에 성공하면:

```text
users.email_verified = true
```

로 변경됩니다.

## 4. Gmail SMTP 이메일 발송

Gmail SMTP를 이용하여 실제 이메일로 인증번호를 전송하도록 구현했습니다.

SMTP 관련 정보는 `.env`에서 관리합니다.

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=...
SMTP_PASSWORD=...
SMTP_FROM=...
```

SMTP 비밀번호는 Gmail 계정의 일반 비밀번호가 아니라 **Google 앱 비밀번호**를 사용합니다.

이메일 발송에는 Python의 `smtplib`과 `EmailMessage`를 사용했습니다.

```python
with smtplib.SMTP_SSL(
    SMTP_HOST,
    SMTP_PORT,
) as smtp:
    smtp.login(
        SMTP_USER,
        SMTP_PASSWORD,
    )

    smtp.send_message(message)
```

## 5. PostgreSQL 인증 관련 테이블

### users

```text
id
email
password_hash
email_verified
created_at
```

### social_accounts

SNS 로그인을 위한 계정 연결 정보를 저장합니다.

```text
id
user_id
provider
provider_user_id
created_at
```

Google, Kakao 등의 SNS 로그인 계정을 하나의 User 계정에 연결할 수 있도록 설계했습니다.

### email_verifications

이메일 인증번호를 관리합니다.

```text
id
user_id
code_hash
expires_at
verified_at
created_at
```

## 6. JWT 로그인

이메일과 비밀번호가 올바른 경우 JWT Access Token을 발급하도록 구현했습니다.

로그인 API:

```text
POST /auth/login
```

로그인 과정:

```text
이메일 + 비밀번호
        ↓
사용자 조회
        ↓
비밀번호 검증
        ↓
이메일 인증 여부 확인
        ↓
JWT Access Token 발급
        ↓
클라이언트에 Token 반환
```

JWT에는 사용자를 식별하기 위한 `sub` 값을 저장합니다.

현재 프로젝트에서는 `User.id`를 `sub`로 사용합니다.

```text
sub = user.id
```

## 7. JWT Secret Key

JWT 서명에 사용하는 Secret Key는 코드에 직접 작성하지 않고 `.env`에서 관리합니다.

```env
JWT_SECRET_KEY=...
JWT_ALGORITHM=HS256
```

`JWT_SECRET_KEY`는 직접 생성한 충분히 긴 랜덤 문자열을 사용합니다.

실제 Secret Key는 GitHub 등에 공개하면 안 됩니다.

따라서 `.gitignore`에 `.env`를 추가하여 비밀정보가 저장소에 올라가지 않도록 관리합니다.

## 8. 로그인 사용자 인증

JWT를 검증하는 FastAPI Dependency를 구현했습니다.

```text
backend/dependencies/auth.py
```

`get_current_user()`가 다음 과정을 담당합니다.

```text
Authorization Header
        ↓
Bearer Token 추출
        ↓
JWT Decode
        ↓
sub에서 User ID 확인
        ↓
PostgreSQL에서 User 조회
        ↓
현재 로그인한 User 반환
```

API 요청에는 다음과 같이 JWT를 전달합니다.

```http
Authorization: Bearer <access_token>
```

이를 통해 로그인한 사용자만 접근할 수 있는 API를 만들 수 있습니다.

## 9. 현재 인증 구조

```text
                    ┌───────────────┐
                    │   회원가입    │
                    │ POST /users   │
                    └───────┬───────┘
                            ↓
                    비밀번호 bcrypt
                            ↓
                      User 생성
                            ↓
                    인증번호 생성
                            ↓
                    Gmail SMTP 발송
                            ↓
                    이메일 인증
                            ↓
                 email_verified = true
                            ↓
                    ┌───────────────┐
                    │     로그인    │
                    │ POST /auth/login
                    └───────┬───────┘
                            ↓
                    비밀번호 검증
                            ↓
                       JWT 발급
                            ↓
                  Authorization Header
                            ↓
                  get_current_user()
                            ↓
                     현재 사용자 확인
```


# Day 3 Trip CRUD / 사용자 권한 / 구글 및 카카오 SNS 로그인

## 오늘의 목표
- trip CURD 완성
- 로그인 사용자별 소유권 관리 및 다른 사용자의 trip 접근 차단 테스트
- google oauth 및 kakao oauth 로그인
- sns 로그인 계정을 social_account 테이블과 연결
- google / kakao 로그인 후에도 trip planner 자체 JWT 발급

## Google SNS 로그인

### Google OAuth 설정

Google Cloud에서 OAuth Client를 생성했다.

```text
Application Type: Web application
Redirect URI: http://localhost:8000/auth/google/callback
```
Client Secret은 외부에 노출하면 안 되므로 `.env`에 저장한다.

### httpx 설치

```powershell
pip install httpx
```

`httpx`를 이용해 OAuth 서버에 토큰 요청과 사용자 정보 요청을 보낸다.

---

### Google OAuth Service

파일:

```text
backend/services/google_oauth.py
```

주요 함수:

```python
get_google_login_url()
get_google_access_token(code)
get_google_user_info(access_token)
```

전체 흐름:

```text
/auth/google/login
        ↓
Google 로그인 페이지
        ↓
authorization code
        ↓
/auth/google/callback
        ↓
Google access token
        ↓
Google 사용자 정보
        ↓
social_accounts 확인
        ↓
User 생성 또는 기존 User 연결
        ↓
Trip Planner JWT 발급
```

최종적으로 Google 토큰을 직접 사용하는 것이 아니라:

```python
create_access_token(user.id)
```

으로 Trip Planner 자체 JWT를 발급한다.


# Kakao SNS 로그인

## Kakao Developers 설정

사용한 값:

```text
REST API Key
Client Secret
Redirect URI
```
Client Secret은 외부에 노출하면 안 되므로 `.env`에 저장한다.

Redirect URI:

```text
http://localhost:8000/auth/kakao/callback
```

---

## Kakao OAuth Service

파일:

```text
backend/services/kakao_oauth.py
```

주요 함수:

```python
get_kakao_login_url()
get_kakao_access_token(code)
get_kakao_user_info(access_token)
```

흐름:

```text
카카오 로그인
      ↓
authorization code
      ↓
Kakao Token API
      ↓
Kakao access token
      ↓
Kakao UserInfo API
      ↓
Kakao 사용자 ID
```

로그인 API:

```text
GET /auth/kakao/login
GET /auth/kakao/callback
```

---

## 9. 카카오 이메일 권한 문제

처음에는 카카오 계정 이메일을 사용하려 했다.

```python
kakao_account = kakao_user.get("kakao_account", {})
email = kakao_account.get("email")
```

하지만 현재 앱에서는 이메일 동의항목이 `권한 없음` 상태여서 이메일을 받을 수 없었다.

따라서 이메일 없이 카카오 고유 ID를 사용하도록 변경했다.

```python
provider_user_id = str(kakao_user["id"])
```

`social_accounts`:

```text
provider = "kakao"
provider_user_id = Kakao 사용자 고유 ID
```

---

## users.email nullable 처리

카카오 로그인에서 이메일을 받지 못할 수 있으므로:

기존:

```python
email: Mapped[str] = mapped_column(
    String(255),
    unique=True,
    nullable=False,
    index=True,
)
```

변경:

```python
email: Mapped[str | None] = mapped_column(
    String(255),
    unique=True,
    nullable=True,
    index=True,
)
```

`UserResponse`도:

```python
email: EmailStr | None
```

로 변경한다.

일반 회원가입의 `UserCreate`에서는 여전히 이메일을 필수로 유지한다.

---

## SocialAccount의 역할

```text
users
   │
   └── social_accounts
```

Google:

```text
provider = "google"
provider_user_id = Google sub
```

Kakao:

```text
provider = "kakao"
provider_user_id = Kakao user id
```

외부 로그인 공급자가 달라도 최종적으로 모두 하나의 `User`와 연결한다.

---

# 오늘 완성된 로그인 구조

```text
                Trip Planner

       ┌────────────┼────────────┐
       │            │            │
       ▼            ▼            ▼

 Email Login    Google Login   Kakao Login
       │            │            │
       ▼            ▼            ▼

 password       Google sub     Kakao ID
       │            │            │
       └────────────┼────────────┘
                    │
                    ▼

                   User
                    │
                    ▼

          Trip Planner JWT 발급
                    │
                    ▼

            get_current_user()
                    │
                    ▼

          보호된 API 사용 가능
                    │
                    ▼

                 /trips
```

로그인 방법은 달라도 최종 인증 방식은 모두 Trip Planner JWT로 통일된다.

---

# 보안 및 추후 개선사항

현재 Google 로그인에서 `state`를 생성하지만 callback에서 실제 검증하는 부분은 추후 보강이 필요하다.

OAuth `state`는 로그인 요청과 callback 요청이 같은 흐름인지 확인하고 CSRF 공격 방어에 사용한다.

개발 중 사용한 디버깅 출력:

```python
print("KAKAO STATUS:", response.status_code)
print("KAKAO ERROR:", response.text)
```

은 운영 전 제거한다.

`.env`에 포함되는 비밀 정보는 GitHub에 올리지 않는다.

```text
DATABASE_URL
SMTP_PASSWORD
JWT_SECRET_KEY
GOOGLE_CLIENT_SECRET
KAKAO_CLIENT_SECRET
```

`.gitignore`:

```gitignore
.env
venv/
__pycache__/
.pytest_cache/
```

---

# TripCS - Day 4

## 오늘 목표

오늘은 여행 일정의 상세 구조를 만들었다.

전체 구조:

User
↓
Trip
↓
TripDay
↓
Schedule

즉 하나의 여행 안에 여러 날짜가 있고,
각 날짜 안에 여러 일정이 들어가는 구조다.

오늘 구현한 핵심 기능:

- `TripDay` 모델 및 API
- `Schedule` 모델 및 CRUD API
- TripDay 날짜 범위 검증
- 같은 Trip 안에서 `day_number` 중복 방지
- Schedule `start_time`을 문자열에서 PostgreSQL `TIME` 타입으로 변경
- Schedule 순서 재정렬 API
- Trip 상세 조회 시 Day + Schedule까지 한 번에 반환
- `joinedload()`를 이용한 관계 데이터 조회
- 주요 오류 해결 및 Alembic migration 수정

## 1. TripDay / Schedule 모델 추가

TripDay는 여행의 하루를 의미한다.

예:

Trip: 오사카 여행

- Day 1: 2026-10-05
- Day 2: 2026-10-06
- Day 3: 2026-10-07


Schedule은 각 날짜 안의 실제 일정을 의미한다.

예:

Day 1

- 09:00 오사카성
- 12:00 점심
- 15:00 도톤보리


## 2. 관계 구조

Trip

```python
days: Mapped[list["TripDay"]] = relationship(
    back_populates="trip",
    cascade="all, delete-orphan",
)
```

## 3. TripDay API

구현한 API:

```text
POST   /trips/{trip_id}/days
GET    /trips/{trip_id}/days
PUT    /trips/{trip_id}/days/{trip_day_id}
DELETE /trips/{trip_id}/days/{trip_day_id}
```

## 4. TripDay 날짜 검증

TripDay 날짜는 반드시 Trip의 시작일과 종료일 사이에 있어야 한다.

```python
if not (
    trip.start_date <= trip_day.date <= trip.end_date
):
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Trip day date must be within trip dates",
    )
```

## 5. Schedule CRUD

구현한 Schedule API:

```text
POST   /trip-days/{trip_day_id}/schedules
GET    /trip-days/{trip_day_id}/schedules
GET    /trip-days/{trip_day_id}/schedules/{schedule_id}
PUT    /trip-days/{trip_day_id}/schedules/{schedule_id}
DELETE /trip-days/{trip_day_id}/schedules/{schedule_id}
```

## 6. schedule_map

Schedule을 ID 기준으로 빠르게 찾기 위해 dictionary를 만들었다.

```python
schedule_map = {
    schedule.id: schedule
    for schedule in schedules
}
```
예:

```python
{
    1: Schedule(...),
    2: Schedule(...),
    3: Schedule(...),
}
```

이후:

```python
schedule = schedule_map[item.schedule_id]
```

처럼 바로 접근할 수 있다.


---

## 7. Trip 상세 전체 조회

기존에는 데이터를 여러 번 요청해야 했다.

```text
GET /trips/{trip_id}
GET /trips/{trip_id}/days
GET /trip-days/{trip_day_id}/schedules
```

이제는:

```text
GET /trips/{trip_id}/detail
```

한 번으로 다음 구조를 받을 수 있다.

```text
Trip
├── Day 1
│   ├── Schedule
│   └── Schedule
└── Day 2
    └── Schedule
```

---

## 8. N+1 문제

연관 데이터를 하나씩 접근할 때 추가 SQL이 반복 실행될 수 있다.

예:

```text
Trip 조회
→ Day 조회
→ Day마다 Schedule 조회
→ Schedule 조회 반복
```

이런 문제를 N+1 문제라고 한다.

이번에는 `joinedload()`를 사용해서 관련 데이터를 함께 로딩하도록 했다.


---

## 9. Day / Schedule 정렬

Day는 `day_number` 기준으로 정렬했다.

```python
trip.days.sort(
    key=lambda day: day.day_number
)
```

Schedule은 `order_index` 기준으로 정렬했다.

```python
for day in trip.days:
    day.schedules.sort(
        key=lambda schedule: schedule.order_index
    )
```


---

# TripCS - Day5

## 오늘의 목표

Day 5에서는 Trip과 TripDay의 자동 동기화, Schedule 정렬 개선, 권한 검사 리팩토링, reorder 검증 강화를 진행했다.

오늘 구현한 핵심 기능:

- Trip 생성 시 TripDay 자동 생성
- Trip 수정 시 TripDay 자동 추가/삭제
- Schedule 정렬 기준 개선
- ownership helper 분리
- `get_owned_trip()`
- `get_owned_trip_day()`
- `get_owned_schedule()`
- reorder 요청 검증 강화
- 중복 `schedule_id` 방지
- 중복 `order_index` 방지
- 음수 `order_index` 방지

---


## 1. Ownership 코드 리팩토링

반복되는 소유권 검사를 다음 파일로 분리했다.

```text
backend/dependencies/ownership.py
```

### get_owned_trip()

```python
def get_owned_trip(
    db: Session,
    trip_id: int,
    user_id: int,
) -> Trip:
    trip = (
        db.query(Trip)
        .filter(
            Trip.id == trip_id,
            Trip.user_id == user_id,
        )
        .first()
    )

    if not trip:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trip not found",
        )

    return trip
```

### get_owned_trip_day()

```python
def get_owned_trip_day(
    db: Session,
    trip_day_id: int,
    user_id: int,
) -> TripDay:
    trip_day = (
        db.query(TripDay)
        .join(Trip)
        .filter(
            TripDay.id == trip_day_id,
            Trip.user_id == user_id,
        )
        .first()
    )

    if not trip_day:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Trip day not found",
        )

    return trip_day
```

### get_owned_schedule()

```python
def get_owned_schedule(
    db: Session,
    trip_day_id: int,
    schedule_id: int,
    user_id: int,
) -> Schedule:
    schedule = (
        db.query(Schedule)
        .join(TripDay)
        .join(Trip)
        .filter(
            Schedule.id == schedule_id,
            Schedule.trip_day_id == trip_day_id,
            Trip.user_id == user_id,
        )
        .first()
    )

    if not schedule:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Schedule not found",
        )

    return schedule
```

리팩토링 장점:

- 코드 중복 감소
- 권한 검사 로직 통합
- 라우터 가독성 향상
- 유지보수성 개선

---

## 2. Schedule reorder 검증 강화

다음 검증을 추가했다.

```text
중복 schedule_id
중복 order_index
음수 order_index
잘못된 schedule_id
```

### 음수 order_index 방지

```python
from pydantic import BaseModel, Field
```

```python
class ScheduleOrderItem(BaseModel):
    schedule_id: int
    order_index: int = Field(ge=0)
```

`ge=0`은 0 이상만 허용한다는 뜻이다.

### schedule_id 중복 검사

```python
schedule_ids = [
    item.schedule_id
    for item in request.schedules
]

if len(schedule_ids) != len(set(schedule_ids)):
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Duplicate schedule_id is not allowed",
    )
```

### order_index 중복 검사

```python
order_indexes = [
    item.order_index
    for item in request.schedules
]

if len(order_indexes) != len(set(order_indexes)):
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Duplicate order_index is not allowed",
    )
```

### 현재 TripDay에 속한 Schedule인지 검증

```python
schedules = (
    db.query(Schedule)
    .filter(
        Schedule.trip_day_id == trip_day.id,
        Schedule.id.in_(schedule_ids),
    )
    .all()
)

if len(schedules) != len(schedule_ids):
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="One or more schedules are invalid",
    )
```

---

# TripCS - Day 6

## 1. 오늘 목표

Day 6에서는 기존에 잘 동작하던 기능을 더 유지보수하기 좋은 구조로 리팩토링하고,
입력 검증과 트랜잭션 처리를 강화했다.

핵심 목표:

```text
Router
↓
Ownership
↓
Service
↓
DB
```

그리고 입력 검증은 Schema가 담당하도록 역할을 분리했다.

```text
Schema
↓
입력값 검증
```

오늘 구현한 핵심 내용:

- Trip 비즈니스 로직을 `services/trip.py`로 분리
- Schedule 비즈니스 로직을 `services/schedule.py`로 분리
- Router를 얇게 정리
- Service에서 `commit / rollback` 처리
- `db.flush()`를 이용한 하나의 트랜잭션 처리
- Trip / TripDay / Schedule Schema 검증 강화
- 공백 문자열 방지
- 길이 제한
- 양수 / 0 이상 숫자 검증
- reorder 빈 리스트 방지
- HTTP 상태 코드 기준 정리


---

## 2. Router와 Service 역할 분리

기존에는 Router 안에서 다음 작업을 모두 처리했다.

```text
요청 받기
인증
소유권 검사
비즈니스 로직
DB 생성/수정/삭제
commit
rollback
응답
```

Day 6부터는 역할을 분리했다.

### Router 역할

```text
요청 받기
↓
로그인 사용자 확인
↓
Ownership 확인
↓
Service 호출
↓
응답 반환
```

### Service 역할

```text
비즈니스 로직
↓
DB 변경
↓
commit
↓
실패 시 rollback
```

이 구조로 변경하면서 Router 코드가 훨씬 짧고 읽기 쉬워졌다.


---

## 3. Trip Service 구조

파일:

```text
backend/services/trip.py
```

현재 주요 함수:

```text
create_trip_with_days()
update_trip_with_days()
delete_trip_service()
```
---

## 3. db.flush()를 사용하는 이유

기존에는 Trip 생성 직후 `commit()`을 하고 TripDay를 만들 수 있었다.

하지만 그렇게 하면:

```text
Trip commit 성공
↓
TripDay 생성 중 실패
```

상황에서 Trip만 DB에 남을 수 있다.

그래서 Day 6에서는:

```python
db.add(new_trip)
db.flush()
```

를 사용했다.

`flush()`는:

```text
INSERT 내용을 DB에 보내서 new_trip.id 확보
하지만 아직 transaction 확정은 아님
```

상태다.

이후 TripDay까지 전부 만든 뒤:

```python
db.commit()
```

을 한 번만 실행한다.

즉:

```text
Trip 생성
+
TripDay 생성
=
하나의 transaction
```


---

---

## 4. Schedule Service 분리

파일:

```text
backend/services/schedule.py
```

주요 함수:

```text
create_schedule_service()
update_schedule_service()
delete_schedule_service()
reorder_schedules_service()
```


---


# TripCS - Day 7

## 1. 오늘 목표

Day 7에서는 Swagger로 직접 확인하던 기능 테스트를 `pytest`로 자동화했다.

핵심 흐름:

```text
기능 구현
↓
pytest 실행
↓
기존 기능이 깨졌는지 자동 확인
```

오늘 테스트한 범위:

- 인증 없이 `/trips` 접근
- 회원가입 / 로그인 / JWT
- Trip 생성
- TripDay 자동 생성
- Trip 수정 시 TripDay 증가 / 감소
- Schedule 생성 / 수정 / 삭제
- Schedule reorder
- Pydantic validation
- Ownership
- Trip validation

---

## 2. 테스트 폴더 구조

```text
trip_planner/
├── backend/
├── tests/
│   ├── __init__.py
│   ├── conftest.py
│   ├── test_auth.py
│   ├── test_trip.py
│   ├── test_schedule.py
│   └── test_ownership.py
└── ...
```
pytest 자동 탐색 기본 규칙:

```text
파일 → test_*.py
함수 → test_...
```

---

## 3. conftest.py 역할

`conftest.py`는 여러 테스트에서 공통으로 사용하는 fixture를 정의하는 파일이다.

주요 역할:

```text
테스트용 DB 준비
↓
FastAPI DB 의존성 교체
↓
TestClient 준비
↓
테스트마다 DB 초기화
↓
인증된 사용자 준비
```

## 4. 테스트용 SQLite DB

실제 TripCS는 PostgreSQL을 사용하지만 테스트에서는 SQLite를 사용했다.

```python
TEST_DATABASE_URL = "sqlite://"
```

테스트 DB를 분리하는 이유:

- 실제 데이터 보호
- 테스트 속도 향상
- 테스트마다 DB 초기화하기 쉬움

---

## 5. 테스트 DB Engine

```python
engine = create_engine(
    TEST_DATABASE_URL,
    connect_args={
        "check_same_thread": False
    },
    poolclass=StaticPool,
)
```

`check_same_thread=False`는 FastAPI `TestClient`가 다른 thread에서 요청을 처리할 수 있기 때문에 SQLite 연결을 다른 thread에서도 사용할 수 있도록 허용한다.

`StaticPool`은 메모리 SQLite 연결을 테스트 중 계속 재사용하도록 한다.

---

## 6. TestingSessionLocal

```python
TestingSessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    autocommit=False,
)
```

실제 DB의 `SessionLocal` 대신 테스트에서 사용할 세션 생성기다.

---

## 7. FastAPI DB Dependency Override

실제 API:

```python
db: Session = Depends(get_db)
```

테스트에서는:

```python
app.dependency_overrides[get_db] = override_get_db
```

로 교체했다.

```text
실제 서버
Depends(get_db)
↓
PostgreSQL
```

```text
pytest
Depends(get_db)
↓
override_get_db()
↓
SQLite 테스트 DB
```

---

## 8. TestClient

```python
@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client
```

Swagger 대신 Python 코드에서 API를 호출할 수 있다.

예:

```python
response = client.get("/trips")
```

---

## 9. fixture란?

pytest fixture는 테스트에서 반복적으로 필요한 준비물을 제공한다.

예:

```python
@pytest.fixture
def client():
    ...
```

테스트에서는:

```python
def test_something(client):
```

처럼 매개변수 이름만 작성하면 pytest가 자동으로 fixture를 넣어준다.

---

## 10. 테스트마다 DB 초기화

중복 이메일 문제를 해결하기 위해 테스트마다 DB를 초기화했다.

```python
@pytest.fixture(autouse=True)
def reset_database():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    yield

    Base.metadata.drop_all(bind=engine)
```

`autouse=True`는 모든 테스트에 자동 적용된다는 뜻이다.

```text
테스트 시작
↓
DB 초기화
↓
테스트 실행
↓
테스트 종료
↓
DB 삭제
```

이 덕분에 테스트끼리 데이터가 서로 영향을 주지 않는다.

---


# TripCS - Day 8

## 1. 오늘 목표

Day 8에서는 새 기능 추가보다 기존 코드의 기술부채와 warning을 정리하고 테스트 구조를 개선했다.

핵심 작업:

- Pydantic v2 deprecated warning 제거
- `datetime.utcnow()` warning 제거
- `utc_now()` 공통 유틸 추가
- 이메일 인증코드 2번 생성 버그 수정
- 테스트 fixture 중복 제거
- `auth_headers` / `second_auth_headers` 최적화
- 테스트 속도 개선
- 전체 회귀 테스트 확인
- 최종 `23 passed, 1 warning`

---

## 2. Pydantic v2 warning 정리

기존:

```python
class Config:
    from_attributes = True
```

변경:

```python
model_config = {
    "from_attributes": True
}
```

Pydantic v2에서는 `class Config` 방식보다 `model_config` 사용을 권장한다.

---

## 3. datetime.utcnow() warning 정리

Python 3.14에서:

```python
datetime.utcnow()
```

사용 시 deprecation warning이 발생했다.

그래서 공통 시간 유틸을 만들었다.

파일:

```text
backend/utils/time.py
```

```python
from datetime import UTC, datetime


def utc_now() -> datetime:
    return datetime.now(UTC).replace(tzinfo=None)
```

현재 DB의 `DateTime` 컬럼이 timezone 없는 구조이므로,
UTC 기준 시간을 만든 뒤 timezone 정보만 제거해서 기존 구조와 맞췄다.

---

## 4. SQLAlchemy default 변경

기존:

```python
default=datetime.utcnow
```

변경:

```python
default=utc_now
```

중요:

```python
default=utc_now
```

처럼 함수 자체를 넘겨야 한다.

```python
default=utc_now()
```

처럼 괄호를 붙이면 import 시점에 바로 실행될 수 있다.

---

## 5. 이메일 인증 만료시간도 변경

기존:

```python
expires_at=datetime.utcnow() + timedelta(minutes=10)
```

변경:

```python
expires_at=utc_now() + timedelta(minutes=10)
```

만료 검사:

```python
if verification.expires_at < utc_now():
    return False
```

인증 성공 시간:

```python
verification.verified_at = utc_now()
```

---

## 6. 이메일 인증코드 2번 생성 버그

회원가입 한 번에 인증코드가 두 번 생성되는 문제가 있었다.

원인:

```text
register_user()
↓
create_user()
    ↓
    create_verification_code()  ← 1번

register_user()
↓
create_verification_code()      ← 2번
```

즉 `services/user.py`와 `routers/user.py` 양쪽에서 인증코드를 생성하고 있었다.

---

## 7. create_user() 역할 정리

`create_user()`는 사용자 생성만 담당하도록 변경했다.

최종 역할:

```text
이메일 중복 확인
↓
비밀번호 hash
↓
User 생성
↓
commit
↓
User 반환
```

인증코드 생성과 이메일 발송은 회원가입 Router에서 한 번만 수행하도록 정리했다.

---

## 8. 최종 회원가입 흐름

```text
POST /users
↓
create_user()
↓
User 생성
↓
create_verification_code()
↓
send_verification_email()
↓
완료
```

인증코드는 이제 한 번만 생성된다.

---
## 9. 테스트 warning 정리 결과

기존에는 Pydantic / datetime 관련 warning이 많이 발생했다.

정리 후:

```text
23 passed
1 warning
```

남은 warning:

```text
StarletteDeprecationWarning:
Using httpx with starlette.testclient is deprecated
```

현재 TripCS 로직 문제는 아니고 TestClient 의존성 관련 warning이므로 known warning으로 남겨두었다.

---

## 10. 기존 테스트 fixture 문제

기존 `auth_headers`는 테스트마다 실제 회원가입과 로그인을 수행했다.

흐름:

```text
회원가입 API
↓
bcrypt hash
↓
인증코드 생성
↓
이메일 발송
↓
email_verified=True
↓
로그인 API
↓
비밀번호 검증
↓
JWT
```

Trip / Schedule 테스트마다 이 과정을 반복하면서 테스트 속도가 느려졌다.

---

## 11. 테스트 목적 분리

```text
test_auth.py
→ 실제 인증 기능 테스트

test_trip.py
test_schedule.py
test_ownership.py
→ 인증된 상태만 필요
```

따라서 인증 기능 자체는 `test_auth.py`에서 실제 흐름으로 테스트하고,
다른 테스트는 빠르게 인증 상태만 준비하도록 변경했다.

---
## 12. Day 8 핵심 개념

오늘 배운 내용:

- deprecated warning 정리
- Pydantic v2 설정 방식
- `datetime.now(UTC)`
- 공통 시간 유틸
- SQLAlchemy default callable
- 중복 호출 디버깅
- 함수 역할 분리
- 테스트 fixture 최적화
- 테스트 helper 분리
- 테스트 목적 분리
- 테스트 속도 개선
- 회귀 테스트

---

# TripCS Day 9 - Place 기능과 Schedule 연결

## 1. 오늘 목표

Day 9에서는 여행 일정에 실제 장소 정보를 연결할 수 있도록 `Place` 기능을 추가했다.

- `Place` 모델 추가
- 장소 검색 API 추가
- 장소 저장 API 추가
- `Schedule`과 `Place` 연결
- `ScheduleResponse`에서 `place_info` 반환
- 잘못된 `place_id` 검증
- Alembic migration 적용
- Place/Schedule 연결 테스트 작성
- 전체 테스트 통과 확인

## 2. Place 모델

`backend/models.py`

```python
class Place(Base):
    __tablename__ = "places"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    address: Mapped[str | None] = mapped_column(String(300), nullable=True)
    latitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    longitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    category: Mapped[str | None] = mapped_column(String(100), nullable=True)

    external_place_id: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True,
        index=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=utc_now,
        nullable=False,
    )
```

## 3. Schedule과 Place 연결

기존 `Schedule.place` 문자열 필드는 유지하고, 새로 `place_id`를 추가했다.

```python
place_id: Mapped[int | None] = mapped_column(
    ForeignKey("places.id"),
    nullable=True,
    index=True,
)

place_info: Mapped["Place | None"] = relationship()
```

구조:

```text
Schedule
├── place        # 기존 문자열 장소명
├── place_id     # places.id FK
└── place_info   # 실제 Place 객체
```
## 4. Place Schema

`backend/schemas/place.py`

```python
class PlaceCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    address: str | None = Field(default=None, max_length=300)
    latitude: float | None = None
    longitude: float | None = None
    category: str | None = Field(default=None, max_length=100)
    external_place_id: str | None = Field(default=None, max_length=255)


class PlaceResponse(BaseModel):
    id: int
    name: str
    address: str | None
    latitude: float | None
    longitude: float | None
    category: str | None
    external_place_id: str | None
    created_at: datetime

    model_config = {"from_attributes": True}
```

## 5. Place 검색/저장 API

현재 실제 지도 API 연동 전 단계라 dummy 검색 데이터를 사용한다.

```text
GET  /places/search
POST /places
```

검색 흐름:

```text
사용자 검색
↓
GET /places/search
↓
dummy 결과 반환
↓
사용자가 장소 선택
↓
POST /places
↓
DB 저장
```

같은 `external_place_id`가 이미 존재하면 새 Place를 만들지 않고 기존 데이터를 재사용한다.

## 6. Schedule Schema에 place_id 추가

`ScheduleCreate`, `ScheduleUpdate`에 추가:

```python
place_id: int | None = Field(
    default=None,
    gt=0,
)
```

처음에는 `ScheduleCreate`가 파일 안에 두 번 정의되어 있었기 때문에 중복 정의를 제거하고 하나로 정리했다.

## 7. ScheduleResponse에 place_info 추가

```python
class ScheduleResponse(BaseModel):
    id: int
    trip_day_id: int
    title: str
    start_time: time | None
    place: str | None
    place_id: int | None
    place_info: PlaceResponse | None
    memo: str | None
    order_index: int
    created_at: datetime

    model_config = {"from_attributes": True}
```

응답 예시:

```json
{
  "id": 1,
  "trip_day_id": 7,
  "title": "오사카성 관광",
  "place": "오사카성",
  "place_id": 1,
  "place_info": {
    "id": 1,
    "name": "오사카성",
    "address": "1-1 Osakajo, Chuo Ward, Osaka",
    "latitude": 34.6873,
    "longitude": 135.5262,
    "category": "관광지",
    "external_place_id": "test-osaka-castle"
  }
}
```

## 8. place_id 검증

Schedule 생성/수정 시 실제 Place가 존재하는지 확인한다.

```python
if schedule_data.place_id is not None:
    place = (
        db.query(Place)
        .filter(Place.id == schedule_data.place_id)
        .first()
    )

    if not place:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid place_id",
        )
```

없는 Place id를 넣으면:

```text
400 Bad Request
Invalid place_id
```

를 반환한다.

# TripCS Day 10 - Google Places API (New) 연동

## 1. 오늘 목표

Day 10에서는 Day 9에서 만든 dummy 장소 검색을 실제 Google Places API (New)로 교체했다.

오늘 핵심 목표:

```text
dummy 장소 검색
→ 실제 Google Places 검색
```

완료한 작업:

- 기존 Google Cloud 프로젝트 `tipplanner` 사용
- Google 로그인용 OAuth 자격증명과 Places API Key 구분
- Places API (New) 활성화
- API Key 발급 및 제한 설정
- `.env`에 Places API Key 저장
- Google Places Text Search API 연동
- Google 응답을 `PlaceSearchResult`로 변환
- 500 / 502 / 403 / 400 에러 디버깅
- 실제 검색 200 응답 확인
- 외부 API 호출 테스트를 mock으로 교체
- 전체 pytest 통과

---

## 2. Google OAuth와 Places API Key 차이

기존 Google 로그인에서 사용하던 값:

```env
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
```

이 값들은 Google OAuth 로그인용이다.

```text
Google 로그인
→ OAuth
→ 사용자 인증
```

Places API는 별도의 API Key를 사용한다.

```env
GOOGLE_PLACES_API_KEY=...
```

즉 구조는 다음과 같다.

```text
tipplanner Google Cloud Project
├── OAuth Client ID / Secret
│   └── Google 로그인용
│
└── API Key
    └── Google Places API용
```

프로젝트는 같이 사용해도 되지만 자격증명 용도는 다르다.

---

## 3. .env 설정

프로젝트 루트의 `.env`에 추가:

```env
GOOGLE_PLACES_API_KEY=실제_API_KEY
```

API Key를 코드에 직접 작성하면 안 된다.

```python
import os

GOOGLE_PLACES_API_KEY = os.getenv(
    "GOOGLE_PLACES_API_KEY"
)
```

`.env` 수정 후에는 서버를 재시작한다.

```bash
Ctrl + C
uvicorn backend.main:app --reload
```

---

## 4. Google Places Text Search API

사용한 엔드포인트:

```text
POST https://places.googleapis.com/v1/places:searchText
```

Request Header:

```text
Content-Type: application/json
X-Goog-Api-Key: GOOGLE_PLACES_API_KEY
X-Goog-FieldMask:
    places.id,
    places.displayName,
    places.formattedAddress,
    places.location,
    places.primaryType
```

Request Body:

```json
{
  "textQuery": "오사카성"
}
```

---

## 5. Google 응답 → TripCS 데이터 매핑

```text
places.id
→ external_place_id

places.displayName.text
→ name

places.formattedAddress
→ address

places.location.latitude
→ latitude

places.location.longitude
→ longitude

places.primaryType
→ category
```

기존 `PlaceSearchResult` 구조를 그대로 활용했다.

---
## 6. 현재 검색 흐름

```text
사용자
↓
GET /places/search?query=오사카성
↓
TripCS
↓
search_places_service()
↓
Google Places Text Search
↓
PlaceSearchResult 변환
↓
검색 결과 반환
```

장소 선택 이후:

```text
POST /places
↓
Place DB 저장
↓
place_id 획득
↓
Schedule.place_id 연결
↓
Trip detail
↓
place_info 반환
```

---

## 7. 외부 API 테스트는 Mock 사용

테스트마다 실제 Google을 호출하면:

```text
느려짐
네트워크 영향
API Key 필요
쿼터/비용 영향
외부 장애 영향
```

이 생길 수 있다.

그래서:

```python
@patch(
    "backend.services.place.httpx.post"
)
```

를 사용해 실제 HTTP 요청 대신 가짜 Google 응답을 반환하도록 했다.

예시:

```python
mock_post.return_value.json.return_value = {
    "places": [
        {
            "id": "ChIJ_test_osaka_castle",
            "formattedAddress": (
                "1-1 Osakajo, Chuo Ward, Osaka, Japan"
            ),
            "location": {
                "latitude": 34.6872571,
                "longitude": 135.5258546,
            },
            "displayName": {
                "text": "Osaka Castle",
                "languageCode": "en",
            },
            "primaryType": "castle",
        }
    ]
}

mock_post.return_value.raise_for_status.return_value = None
```

---

## 8. API Key도 테스트용으로 Patch

테스트 환경에서 실제 API Key가 없어도 되도록:

```python
from backend.services import place as place_service


with patch.object(
    place_service,
    "GOOGLE_PLACES_API_KEY",
    "test-api-key",
):
    response = client.get(
        "/places/search",
        params={
            "query": "오사카성",
        },
    )
```

로 처리했다.

즉 테스트에서는:

```text
실제 Google API 호출 X
실제 API Key X

mock 응답 O
test-api-key O
```

---

# TripCS Day 11 - Google Places 개선

## 1. 오늘 목표

Day 11에서는 Day 10에서 연결한 Google Places 검색을 실제 서비스에서 쓰기 더 좋게 다듬었다.

오늘 핵심 목표:

```text
Google Places 연결
→ 사용자 친화적인 장소 검색으로 개선
```

완료한 작업:

- 검색 결과 한국어 우선
- 검색 결과 최대 5개 제한
- 서버에서도 `[:5]`로 한 번 더 제한
- 선택적으로 latitude / longitude 받기
- `locationBias`로 특정 위치 주변 검색 우선
- 좌표가 없어도 기존 검색 유지
- locationBias 유무 테스트 추가
- Place 이름 공백 validation
- latitude / longitude 범위 validation
- validation 테스트 추가
- Trip detail에서 `place_info` eager loading
- 전체 pytest 통과

## 2. 한국어 우선 + 결과 5개 제한

```python
body = {
    "textQuery": query,
    "languageCode": "ko",
    "pageSize": 5,
}
```

그리고 서버에서도:

```python
places = data.get(
    "places",
    [],
)[:5]
```

로 한 번 더 제한했다.

## 3. 위치 기반 검색 준비

```python
def search_places_service(
    query: str,
    latitude: float | None = None,
    longitude: float | None = None,
) -> list[PlaceSearchResult]:
```

좌표가 둘 다 있으면:

```python
if latitude is not None and longitude is not None:
    body["locationBias"] = {
        "circle": {
            "center": {
                "latitude": latitude,
                "longitude": longitude,
            },
            "radius": 10000.0,
        }
    }
```

현재 반경은 10km다.

## 4. Router에서 좌표 받기

```python
@router.get(
    "/search",
    response_model=list[PlaceSearchResult],
)
def search_places(
    query: str = Query(
        min_length=1,
        max_length=100,
    ),
    latitude: float | None = Query(
        default=None,
        ge=-90,
        le=90,
    ),
    longitude: float | None = Query(
        default=None,
        ge=-180,
        le=180,
    ),
):
    return search_places_service(
        query=query,
        latitude=latitude,
        longitude=longitude,
    )
```

Swagger에서는 직접 좌표를 넣어 테스트하지만, 실제 서비스에서는 사용자가 좌표를 직접 입력하지 않는 방향으로 간다.

## 5. 실제 서비스 UX 방향

사용자는:

```text
스타벅스
```

만 검색한다.

프론트 또는 백엔드가 여행 목적지 기준 좌표를 자동으로 붙인다.

```text
query=스타벅스
latitude=34.6937
longitude=135.5023
```

Day 12에서는 이를 `trip_id` 기반으로 자동화하는 방향을 생각할 수 있다.


# TripCS Day 12 - trip_id 기반 장소 검색 자동화

## 1. 오늘 목표

Day 12에서는 사용자가 latitude / longitude를 직접 넣지 않아도
현재 여행의 목적지를 기준으로 장소를 검색할 수 있게 만들었다.

핵심 목표:

```text
query + trip_id
↓
Trip 소유권 확인
↓
Trip.destination 확인
↓
destination 좌표 조회
↓
locationBias 자동 적용
↓
Google Places 검색
```

---

## 2. 기존 방식의 한계

Day 11까지는 장소 검색 시 좌표를 직접 넣을 수 있었다.

```text
query=스타벅스
latitude=34.6937
longitude=135.5023
```

하지만 실제 서비스에서는 사용자가 좌표를 직접 입력하게 만들면 UX가 좋지 않다.

그래서 Day 12에서는 `trip_id`만 받아서 백엔드가 자동으로 목적지를 찾도록 개선했다.

---

## 3. /places/search에 trip_id 추가

`backend/routers/place.py`

핵심 구조:

```python
def search_places(
    query: str,
    trip_id: int | None = None,
    latitude: float | None = None,
    longitude: float | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    destination = None

    if trip_id is not None:
        trip = get_owned_trip(
            db=db,
            trip_id=trip_id,
            user_id=current_user.id,
        )

        destination = trip.destination

    return search_places_service(
        query=query,
        latitude=latitude,
        longitude=longitude,
        destination=destination,
    )
```

핵심은:

```text
trip_id
↓
get_owned_trip()
↓
내 Trip인지 확인
↓
trip.destination 확보
```

이다.

---

## 4. destination 파라미터 추가

`backend/services/place.py`

```python
def search_places_service(
    query: str,
    latitude: float | None = None,
    longitude: float | None = None,
    destination: str | None = None,
) -> list[PlaceSearchResult]:
```

이제 service는:

```text
직접 좌표
또는
Trip destination
```

둘 중 하나를 이용할 수 있다.

---

## 5. destination을 좌표로 변환

좌표가 없고 destination이 있으면 Google Places API로 목적지 좌표를 먼저 조회한다.

```python
if (
    destination
    and latitude is None
    and longitude is None
):
    destination_body = {
        "textQuery": destination,
        "languageCode": "ko",
        "pageSize": 1,
    }
```

FieldMask는 좌표만 필요하기 때문에:

```python
"X-Goog-FieldMask": "places.location"
```

만 요청한다.

---

## 6. 1차 Google 호출

예:

```text
destination = 오사카
```

이면 먼저:

```text
Google Places
textQuery = 오사카
pageSize = 1
```

로 요청한다.

응답에서:

```python
latitude = destination_location.get(
    "latitude"
)

longitude = destination_location.get(
    "longitude"
)
```

로 좌표를 얻는다.

---

## 7. 2차 Google 호출

좌표를 얻은 뒤 실제 검색어를 다시 검색한다.

예:

```text
query = 스타벅스
```

최종 body:

```python
body = {
    "textQuery": query,
    "languageCode": "ko",
    "pageSize": 5,
}
```

좌표가 존재하면:

```python
body["locationBias"] = {
    "circle": {
        "center": {
            "latitude": latitude,
            "longitude": longitude,
        },
        "radius": 10000.0,
    }
}
```

를 넣는다.

---

## 8. 최종 동작 흐름

예:

```text
query = 스타벅스
trip_id = 3
```

백엔드:

```text
Trip 3 조회
↓
destination = 오사카
↓
Google Places에서 오사카 검색
↓
오사카 좌표 확보
↓
locationBias 10km 적용
↓
스타벅스 검색
↓
오사카 근처 스타벅스 최대 5개 반환
```

---

## 9. 실제 동작 확인

처음 테스트에서는 Trip.destination이 의미 없는 `"string"` 값이라
의정부 주변 검색 결과가 나왔다.

이후 destination을:

```text
오사카
```

로 저장한 Trip으로 다시 검색하자:

```text
스타벅스 커피 사쿠라바시 플라자 빌딩점
스타벅스 커피 히고바시 미나미점
스타벅스 다이마루 우메다
...
```

처럼 오사카 주변 결과가 정상적으로 반환되었다.

즉 `trip_id → destination → 좌표 → locationBias` 흐름이 제대로 작동함을 확인했다.

---

## 10. destination을 못 찾았을 때 fallback

destination 검색 결과가 비어 있으면:

```python
destination_places = []
```

가 된다.

이 경우 latitude / longitude가 설정되지 않기 때문에
`locationBias` 없이 일반 장소 검색으로 넘어간다.

즉:

```text
목적지 좌표 찾음
→ 위치 기반 검색

목적지 좌표 못 찾음
→ 일반 검색 fallback
```

이다.

---
# Day 12 완료

Day 12에서 TripCS의 장소 검색이
단순 키워드 검색에서 여행 컨텍스트를 이해하는 검색으로 발전했다.

```text
스타벅스
```

라는 같은 검색어도:

```text
오사카 Trip
→ 오사카 스타벅스

서울 Trip
→ 서울 스타벅스
```

처럼 현재 여행 목적지에 맞는 결과를 우선해서 반환할 수 있게 되었다.


# TripCS — Day 13 학습 README

## 오늘의 목표

Trip 생성 시 여행 목적지 좌표를 조회해서 DB에 저장하고, 이후 장소 검색에서는 저장된 좌표를 재사용한다.

- Day12: 장소 검색 1회당 Google Places API 호출 2회 (목적지 좌표 조회 + 장소 검색)
- Day13: 좌표가 저장된 Trip의 장소 검색 1회당 Google Places API 호출 1회 (장소 검색만)

## 1. Trip 모델과 DB 변경

Trip 모델에 다음 두 필드를 추가했다.

```python
destination_latitude: Mapped[float | None] = mapped_column(Float, nullable=True)
destination_longitude: Mapped[float | None] = mapped_column(Float, nullable=True)
```

Alembic으로 마이그레이션을 만들고 적용했다.

```bash
alembic revision --autogenerate -m "add destination coordinates to trips"
alembic upgrade head
```

모델 코드 변경만으로 실제 DB 테이블이 바뀌지는 않으므로 마이그레이션이 필요하다.

TripResponse에도 두 좌표 필드를 추가해 API 응답에서 확인할 수 있게 했다.

## 2. 목적지 좌표 조회 함수 분리

`backend/services/place.py`에 `resolve_destination_coordinates(destination)`를 두었다.

Google Places Text Search에 목적지를 보내고, 첫 결과의 위치를 `(latitude, longitude)`로 반환한다.
결과가 없으면 `(None, None)`을 반환한다. 요청 오류는 502로 처리한다.

```python
latitude, longitude = resolve_destination_coordinates("오사카")
```

이 함수는 Trip 생성 및 목적지 변경 시 재사용한다.

## 3. Trip 생성 시 좌표 저장

`backend/services/trip.py`의 `create_trip_with_days()`에서 Trip을 만들기 전 목적지 좌표를 조회한다.

```python
latitude, longitude = resolve_destination_coordinates(trip_data.destination)

new_trip = Trip(
    user_id=current_user.id,
    title=trip_data.title,
    destination=trip_data.destination,
    destination_latitude=latitude,
    destination_longitude=longitude,
    start_date=trip_data.start_date,
    end_date=trip_data.end_date,
)
```

기존처럼 `db.flush()`로 Trip ID를 확보한 뒤 TripDay를 생성하고 커밋한다.
현재 구현에서는 Google API 조회 오류가 나면 Trip 생성도 실패할 수 있다.

## 4. Trip 수정 시 필요한 경우에만 재조회

```python
destination_changed = trip.destination != trip_data.destination

if destination_changed:
    latitude, longitude = resolve_destination_coordinates(trip_data.destination)
    trip.destination_latitude = latitude
    trip.destination_longitude = longitude
```

여행 제목이나 날짜만 변경하면 좌표 조회를 다시 하지 않는다.
목적지 자체가 변경되면 좌표도 함께 갱신한다.

## 5. 장소 검색 시 저장 좌표 사용

`backend/routers/place.py`에서 `trip_id`가 주어지면 소유권 검사 후 Trip에 저장된 좌표를 읽는다.

```python
trip = get_owned_trip(db=db, trip_id=trip_id, user_id=current_user.id)

if latitude is None and longitude is None:
    latitude = trip.destination_latitude
    longitude = trip.destination_longitude

return search_places_service(query=query, latitude=latitude, longitude=longitude)
```

`search_places_service()`에서는 더 이상 `destination` 문자열을 받아 좌표를 먼저 조회할 필요가 없다.
좌표가 둘 다 존재하면 `locationBias`를 추가해 실제 장소 검색을 수행한다.

## 6. 테스트에서 확인한 내용

- Trip 생성 시 반환된 좌표가 예상값과 일치하는가?
- `trip_id`로 장소 검색할 때 저장된 좌표가 `locationBias`에 들어가는가?
- Trip 생성 시 1회 + 장소 검색 시 1회 호출되며, 장소 검색 구간에서 추가 호출은 1회뿐인가?
- 목적지가 오사카에서 도쿄로 바뀌면 좌표가 갱신되는가?
- 제목·날짜만 바뀌면 Google API를 다시 호출하지 않는가?

테스트에서는 `unittest.mock.patch`로 Google API 호출을 모의 응답으로 대체했다.
최종 `pytest -v` 전체 테스트 통과를 확인했다.


# TripCS Day 14 - Google Places API 장애 대응 및 자동 재시도

## 1. 오늘 목표

Day 13에서는 `Trip` 생성 시 목적지 좌표를 DB에 저장해서 장소 검색 때마다 Google Places API를 두 번 호출하던 구조를 개선했다.

Day 14에서는 **외부 API가 일시적으로 실패해도 여행 생성·수정을 계속할 수 있도록** fallback을 적용하고, **일시적인 장애에 한해서 제한적으로 재시도**하도록 개선했다.

오늘 구현한 내용:

- Trip 생성 시 Google 좌표 조회에 실패해도 여행 데이터 저장
- Trip 목적지 수정 시 Google 좌표 조회 실패하면 새 목적지만 저장하고 이전 좌표는 `None`으로 초기화
- Google Places 요청·예외 처리 공통 함수 `request_google_places()` 분리
- HTTP 오류 / 타임아웃 / 연결 실패를 구분
- 429·5xx·Timeout에 최대 3회 재시도
- Exponential Backoff(0.2초 → 0.4초) 적용
- Mock과 `pytest.mark.parametrize`로 장애 상황 검증
- 전체 `pytest -v` 통과

---

## 2. 기존 구조의 문제

Day 13에서는 Trip 생성 시 Google Places에 목적지 좌표를 요청했다.

```text
Trip 생성 요청
    ↓
resolve_destination_coordinates("오사카")
    ↓
Google Places 장애 발생
    ↓
HTTPException 발생
    ↓
Trip 생성 실패
```

좌표 조회는 편의 기능이지만, 해당 기능의 장애가 핵심 기능인 **여행 생성 전체를 막는 문제**가 있었다.

오늘은 여행 생성과 외부 API 장애의 영향을 분리하는 방향으로 개선했다.

---

## 3. Trip 생성·수정 fallback

파일: `backend/services/trip.py`

반복되는 오류 처리 코드를 공통 함수로 분리했다.

```python
from fastapi import HTTPException
from backend.services.place import resolve_destination_coordinates


def get_destination_coordinates_with_fallback(
    destination: str,
) -> tuple[float | None, float | None]:
    try:
        return resolve_destination_coordinates(destination)

    except HTTPException as exc:
        if exc.status_code not in (502, 503, 504):
            raise

        return None, None
```

- 정상 응답 → `(latitude, longitude)` 반환
- 허용한 외부 API 오류(502·503·504) → `(None, None)` 반환
- 그 외 오류 → `raise`로 다시 전달

Trip 생성 함수에서 사용한다.

```python
destination_latitude, destination_longitude = (
    get_destination_coordinates_with_fallback(
        trip_data.destination
    )
)

new_trip = Trip(
    user_id=current_user.id,
    title=trip_data.title,
    destination=trip_data.destination,
    destination_latitude=destination_latitude,
    destination_longitude=destination_longitude,
    start_date=trip_data.start_date,
    end_date=trip_data.end_date,
)
```

이제 좌표 조회에 실패해도 기존 `db.flush()` → `TripDay` 생성 → `db.commit()` 흐름을 이어갈 수 있다.

### 목적지 변경 시 주의할 점

기존 오사카 여행을 도쿄로 바꾸는데 도쿄 좌표를 조회하지 못했다면, 예전 오사카 좌표를 유지하면 안 된다.

```python
destination_changed = (
    trip.destination != trip_data.destination
)

if destination_changed:
    destination_latitude, destination_longitude = (
        get_destination_coordinates_with_fallback(
            trip_data.destination
        )
    )

# 기존 DB 수정 흐름 안에서
trip.destination = trip_data.destination

if destination_changed:
    trip.destination_latitude = destination_latitude
    trip.destination_longitude = destination_longitude
```

좌표 조회가 실패하면 두 좌표가 `None`이므로, **새 목적지에 이전 목적지의 좌표가 잘못 남는 문제**를 피한다.

---

## 4. Google Places 요청 함수 공통화

파일: `backend/services/place.py`

기존에는 `resolve_destination_coordinates()`와 `search_places_service()`가 각각 `httpx.post()`와 예외 처리를 직접 수행했다.

```text
이전
resolve_destination_coordinates() → httpx.post() + 예외 처리
search_places_service()         → httpx.post() + 예외 처리

변경
resolve_destination_coordinates() ─┐
                                   ├→ request_google_places()
search_places_service() ───────────┘
```

공통 함수는 요청을 전송하고, 성공하면 JSON을 반환하고, 실패하면 상황에 맞는 `HTTPException`을 발생시킨다.

호출 예시:

```python
data = request_google_places(
    body={
        "textQuery": destination,
        "languageCode": "ko",
        "pageSize": 1,
    },
    field_mask="places.location",
)
```

이렇게 하면 공통 오류 처리 정책을 한 곳에서 관리할 수 있다.

---

## 5. HTTP 오류 구분

Google Places API 오류를 우리 API의 오류로 변환했다.

| Google/API 상황 | TripCS 응답 | 재시도 |
|---|---|---|
| 400, 403 등 일반 HTTP 오류 | 502 Bad Gateway | 없음 |
| 429 호출 제한 | 503 Service Unavailable | 최대 3회 |
| 500 이상 서버 오류 | 503 Service Unavailable | 최대 3회 |
| Timeout | 504 Gateway Timeout | 최대 3회 |
| 일반 연결 실패 (`RequestError`) | 502 Bad Gateway | 없음 |

핵심 예외 처리:

```python
except httpx.TimeoutException as exc:
    # 마지막 시도까지 실패하면 504
    ...

except httpx.HTTPStatusError as exc:
    google_status = exc.response.status_code
    if google_status == 429 or google_status >= 500:
        # 마지막 시도까지 실패하면 503
        ...
    else:
        # 400, 403 등은 즉시 502
        ...

except httpx.RequestError as exc:
    # 연결 실패는 즉시 502
    ...
```

`TimeoutException`은 `RequestError` 계열이므로 **더 구체적인 예외를 먼저 검사**한다.

> 주의: 현재 구현은 Google의 400·403도 502로 변환한다. 그 결과 Trip의 fallback 함수가 이 오류까지 허용하게 된다. 실제 운영에서는 API Key 설정·권한 문제와 일시적 장애를 별도로 구분하는 개선이 필요하다.

---

## 6. Retry와 Exponential Backoff

일시적 오류가 발생했을 때 최대 세 번 요청하도록 구성했다.

```python
import time

max_attempts = 3

for attempt in range(max_attempts):
    try:
        response = httpx.post(
            GOOGLE_PLACES_SEARCH_URL,
            headers=headers,
            json=body,
            timeout=10.0,
        )
        response.raise_for_status()
        return response.json()

    except httpx.TimeoutException as exc:
        if attempt == max_attempts - 1:
            raise HTTPException(
                status_code=504,
                detail="Google Places API timeout",
            ) from exc

    except httpx.HTTPStatusError as exc:
        google_status = exc.response.status_code

        if google_status == 429 or google_status >= 500:
            if attempt == max_attempts - 1:
                raise HTTPException(
                    status_code=503,
                    detail="Google Places API temporarily unavailable",
                ) from exc
        else:
            raise HTTPException(
                status_code=502,
                detail="Google Places API request failed",
            ) from exc

    except httpx.RequestError as exc:
        raise HTTPException(
            status_code=502,
            detail="Google Places API connection failed",
        ) from exc

    time.sleep(0.2 * (2 ** attempt))
```

**최대 3회**는 최초 요청까지 포함한 횟수다.

```text
1번째 요청 실패 → 0.2초 대기
2번째 요청 실패 → 0.4초 대기
3번째 요청 실패 → 최종 오류 반환 (추가 대기 없음)
```

`0.2 * (2 ** attempt)`는 실패가 이어질수록 대기 시간을 늘리는 **지수 백오프** 계산식이다.

성공하면 `return response.json()`으로 루프를 즉시 종료하므로 불필요한 재요청을 하지 않는다.

---

## 7. Mock 테스트

파일:

```text
tests/test_trip.py
tests/test_place.py
```

실제 Google API를 호출하면 네트워크 상태, 쿼터, 비용 등에 영향을 받기 때문에 `unittest.mock.patch`를 사용했다.

### Trip 생성·수정 fallback 테스트

- `test_create_trip_when_google_api_fails`: 좌표 조회 502여도 Trip 생성 201, 좌표는 `None`
- `test_update_trip_when_google_api_fails`: 오사카 → 도쿄 수정 중 502여도 200, 목적지는 도쿄로 변경하고 좌표 초기화

### HTTP 오류 매개변수 테스트

```python
@pytest.mark.parametrize(
    "google_status, expected_status, expected_calls",
    [
        (400, 502, 1),
        (403, 502, 1),
        (429, 503, 3),
        (500, 503, 3),
        (503, 503, 3),
    ],
)
```

`parametrize`를 사용하면 하나의 테스트 함수를 서로 다른 오류 코드에 반복 실행할 수 있다.

### Retry 성공 테스트

```python
mock_post.side_effect = [
    httpx.Response(503, request=request),
    httpx.Response(
        200,
        request=request,
        json={"places": []},
    ),
]

# 첫 호출 503 → 두 번째 호출 200
assert mock_post.call_count == 2
mock_sleep.assert_called_once_with(0.2)
```

`time.sleep()`도 Mock으로 대체하여 테스트 실행 중 실제로 기다리지 않게 했다.

### 요청 횟수 검증 기준

```text
400 / 403       → 1회
429 / 5xx       → 3회 (계속 실패할 때)
Timeout         → 3회 (계속 실패할 때)
ConnectError    → 1회
503 → 200       → 2회 (복구 성공)
```

---

## 9. 전체 테스트

프로젝트 루트(`D:\\code\\python\\trip_planner`)에서 실행:

```powershell
pytest tests/test_place.py -v
pytest tests/test_trip.py -v
pytest -v
```

Day 14 작업 후 전체 테스트 통과를 확인했다. 실제 Google API가 아닌 Mock 응답을 이용해 오류·재시도 흐름을 검증했다.

---

## 10. 현재 구조

```text
사용자 Trip 생성 / 목적지 수정
             ↓
get_destination_coordinates_with_fallback()
             ↓
resolve_destination_coordinates()
             ↓
request_google_places()
             ↓
Google Places API 요청 (최대 3회)
             ↓
     ┌───────┴────────┐
   성공              최종 실패
     ↓                   ↓
  좌표 저장           좌표 None
     └───────┬──────────┘
             ↓
         Trip 저장
```

장소 검색은 Trip에 저장된 좌표를 재사용한다. Google 장소 검색 자체가 최종 실패하면 그 검색 요청에는 502·503·504 등을 반환한다.

---

# TripCS Day 15 - Schedule 종료 시간 및 일정 충돌 검증

## 1. 오늘 목표

Day 15에서는 기존 Schedule의 시작 시간(`start_time`)에 종료 시간(`end_time`)을 추가하고, 같은 여행 날짜(`TripDay`) 안에서 일정 시간이 겹치지 않도록 검증했다.

완료한 작업:

- `Schedule.end_time` 컬럼 추가
- Alembic migration 생성 및 PostgreSQL 적용
- `ScheduleCreate` / `ScheduleUpdate` / `ScheduleResponse`에 `end_time` 반영
- 종료 시간이 시작 시간보다 늦은지 Pydantic에서 검증
- Schedule 생성·수정 시 시간 충돌 검사
- 수정할 때 현재 Schedule 자신을 충돌 대상에서 제외
- 기존 Place 검증, 삭제 및 reorder 기능 유지
- 정상·충돌·경계 시간·수정·다른 날짜·종료 시간 누락 테스트 추가
- `pytest` 전체 테스트 통과

---

## 2. 기존 Schedule 구조의 한계

Day 14까지 Schedule에는 시작 시간만 있었다.

```text
Schedule
├── title
├── start_time
├── place_id
├── memo
└── order_index
```

이 상태에서는 일정이 언제 끝나는지 알 수 없으므로 다음처럼 두 일정이 겹쳐도 확인하기 어려웠다.

```text
오사카성 관광   09:00 ~ 11:00
점심 식사      10:30 ~ 12:00
                      ↑ 30분 겹침
```

Day 15에서는 `end_time`을 추가해 일정의 시간 구간을 다루기 시작했다.

---

## 3. Schedule 모델과 DB 변경

파일: `backend/models.py`

기존 `start_time` 아래에 `end_time`을 추가했다.

```python
start_time: Mapped[time | None] = mapped_column(
    Time,
    nullable=True,
)

end_time: Mapped[time | None] = mapped_column(
    Time,
    nullable=True,
)
```

`nullable=True`로 설정한 이유는 기존에 생성된 일정에는 종료 시간 정보가 없기 때문이다. 기존 데이터를 삭제하거나 강제로 종료 시간을 채우지 않고 변경 사항을 적용할 수 있다.


## 4. Pydantic Schema 변경

파일: `backend/schemas/schedule.py`

```python
# ScheduleCreate
start_time: time | None = None
end_time: time | None = None

# ScheduleUpdate
start_time: time | None = None
end_time: time | None = None

# ScheduleResponse
start_time: time | None
end_time: time | None
```

Schedule 생성 및 수정 Schema에 시간 범위 검증을 추가했다.

```python
from pydantic import model_validator

@model_validator(mode="after")
def validate_time_range(self):
    if self.start_time is not None and self.end_time is not None:
        if self.end_time <= self.start_time:
            raise ValueError(
                "end_time must be later than start_time"
            )
    return self
```

검증 기준:

```text
09:00 ~ 11:00  → 정상
11:00 ~ 11:00  → 오류
15:00 ~ 13:00  → 오류
09:00 ~ None   → 허용 (기존 데이터 호환)
```

잘못된 시간 범위로 API 요청을 보내면 FastAPI의 입력 검증 단계에서 `422` 응답이 발생한다.

현재 정책은 **같은 날짜 안에서 시작하고 종료하는 일정**을 기준으로 한다. 자정을 넘기는 일정은 별도 정책이 필요하다.

---

## 5. 일정 시간 충돌 검사 함수

파일: `backend/services/schedule.py`

충돌 검사를 여러 함수에서 재사용하기 위해 `validate_schedule_conflict()`를 분리했다.

```python
from datetime import time


def validate_schedule_conflict(
    db: Session,
    trip_day_id: int,
    start_time: time | None,
    end_time: time | None,
    exclude_schedule_id: int | None = None,
) -> None:
    if start_time is None or end_time is None:
        return

    query = db.query(Schedule).filter(
        Schedule.trip_day_id == trip_day_id,
        Schedule.start_time.isnot(None),
        Schedule.end_time.isnot(None),
        Schedule.start_time < end_time,
        Schedule.end_time > start_time,
    )

    if exclude_schedule_id is not None:
        query = query.filter(
            Schedule.id != exclude_schedule_id
        )

    existing_schedule = query.first()

    if existing_schedule:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Schedule time conflicts with an existing schedule",
        )
```

### 충돌 판단 조건

두 일정 A(기존 일정), B(새 일정)가 겹치는 조건:

```python
existing.start_time < new.end_time and existing.end_time > new.start_time
```

SQLAlchemy에서는 이를 쿼리 조건으로 검사한다.

```python
Schedule.start_time < end_time,
Schedule.end_time > start_time,
```

예시:

| 기존 일정 | 새 일정 | 결과 |
|---|---|---|
| 09:00~11:00 | 10:30~12:00 | 충돌 → 400 |
| 09:00~11:00 | 11:00~12:00 | 허용 → 201 |
| 09:00~11:00 | 13:00~15:00 | 허용 → 201 |

종료 시각과 다음 일정 시작 시각이 **정확히 같으면 겹치지 않는 것으로 처리**한다.

---


# TripCS Day 16 - Schedule 정렬 옵션 및 조회 API 개선

## 1. 오늘 목표

Day 15에서 일정의 시작·종료 시간과 충돌 검사를 구현했다. Day 16에서는 사용자가 직접 지정한 순서와 실제 시작 시간 순서를 구분하여 일정 목록을 조회할 수 있도록 개선했다.

완료한 작업:

- `GET /trip-days/{trip_day_id}/schedules`에 `sort_by` 쿼리 파라미터 추가
- `manual` / `time` 두 가지 정렬 지원
- 기존 사용자를 위해 기본값을 `manual`로 설정
- 시작 시간이 없는 일정은 시간순 정렬에서 마지막에 배치
- Router의 직접 DB 조회를 Service 함수로 분리
- 기존 `get_owned_trip_day()` 소유권 검사 유지
- 기존 Schedule reorder 기능 유지 및 정렬 옵션 독립성 확인
- 잘못된 정렬 옵션에 422 응답 확인
- 다른 사용자 접근 시 404 응답 확인
- 전체 pytest 통과

---

## 2. 기존 방식의 한계

기존 목록 조회 Router는 다음과 같이 정렬했다.

```python
schedules = (
    db.query(Schedule)
    .filter(Schedule.trip_day_id == trip_day.id)
    .order_by(Schedule.order_index, Schedule.start_time)
    .all()
)
```

이 방식에서는 `order_index`가 우선이므로, 사용자가 실제 시작 시간순으로 일정을 보고 싶어도 별도 선택지가 없었다.

`order_index`는 **사용자 수동 순서**, `start_time`은 **일정 시작 시각**이라는 서로 다른 의미를 가진다.

---

## 3. API 변경

기존 엔드포인트를 그대로 사용하고 쿼리 파라미터만 추가했다.

```http
GET /trip-days/{trip_day_id}/schedules
GET /trip-days/{trip_day_id}/schedules?sort_by=manual
GET /trip-days/{trip_day_id}/schedules?sort_by=time
```

- `manual`: `order_index` 오름차순, 동률이면 `id` 오름차순
- `time`: `start_time` 오름차순, 시간이 없으면 마지막, 동률이면 `order_index`와 `id`로 정렬
- 파라미터 생략: `manual` 적용
- `random`처럼 허용하지 않은 옵션: 422 반환

기본값을 기존 수동 정렬로 유지하여 API 사용 방식의 하위 호환성을 확보했다.

---

## 4. Router 수정

파일: `backend/routers/schedule.py`

```python
from typing import Literal

from backend.services.schedule import get_schedules_sorted_service

@router.get("", response_model=list[ScheduleResponse])
def get_schedules(
    trip_day_id: int,
    sort_by: Literal["manual", "time"] = "manual",
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    trip_day = get_owned_trip_day(
        db=db,
        trip_day_id=trip_day_id,
        user_id=current_user.id,
    )

    return get_schedules_sorted_service(
        db=db,
        trip_day_id=trip_day.id,
        sort_by=sort_by,
    )
```

`Literal["manual", "time"]`을 사용하면 FastAPI/Pydantic이 허용된 값만 받도록 검증한다.

Router는 요청과 인증·소유권 검사를 처리하고, 정렬에 관한 DB 조회는 Service에 위임했다.

---

## 5. Service에 정렬 함수 추가

파일: `backend/services/schedule.py`

```python
from typing import Literal
from sqlalchemy import nulls_last


def get_schedules_sorted_service(
    db: Session,
    trip_day_id: int,
    sort_by: Literal["manual", "time"] = "manual",
) -> list[Schedule]:
    query = db.query(Schedule).filter(
        Schedule.trip_day_id == trip_day_id
    )

    if sort_by == "time":
        query = query.order_by(
            nulls_last(Schedule.start_time.asc()),
            Schedule.order_index.asc(),
            Schedule.id.asc(),
        )
    else:
        query = query.order_by(
            Schedule.order_index.asc(),
            Schedule.id.asc(),
        )

    return query.all()
```

주요 개념:

- `.filter()`: 해당 TripDay의 일정만 조회한다.
- `.asc()`: 오름차순 정렬이다.
- `nulls_last()`: 시작 시간이 `NULL`인 항목을 맨 뒤로 보낸다.
- `Schedule.id.asc()`: 앞의 정렬 값이 같을 때 결과 순서를 안정적으로 결정한다.
- `.all()`: 조회 결과를 리스트로 반환한다.

---

## 6. pytest 테스트

파일: `tests/test_schedule.py`

검증한 내용:

1. 수동 정렬이 `order_index` 순서로 반환되는가?
2. 시간순 정렬이 `start_time` 순서로 반환되는가?
3. 시간 미정(`None`) 일정은 시간순 결과의 마지막에 나오는가?
4. 허용하지 않은 `sort_by` 값은 422를 반환하는가?
5. Reorder 뒤 수동 순서가 변경되는가?
6. Reorder 뒤에도 시간순 정렬은 영향을 받지 않는가?
7. 다른 사용자가 일정 목록을 조회하면 404를 반환하는가?
8. 기존 Day 1~15 기능에 회귀 오류가 없는가?

실행 명령:

```powershell
pytest tests/test_schedule.py -v
pytest -v
```

최종 결과: **전체 테스트 통과**. 구체적인 통과 개수는 실행 로그를 별도로 기록하지 않았다.

---


# TripCS Day 17 - Trip 상세 조회 정렬 옵션 통합

## 1. 오늘 목표

Day 16에서는 **특정 TripDay의 Schedule 목록 조회**에서 `sort_by=manual | time`을 지원했다. Day 17에서는 같은 정렬 옵션을 **여행 전체 상세 조회**인 `GET /trips/{trip_id}/detail`에도 적용하여, 화면에 표시되는 일정 순서가 API별로 달라지지 않도록 개선했다.

완료한 작업:

- Trip 상세 조회 API에 `sort_by` 쿼리 파라미터 추가
- 기본값 `manual`로 기존 호출 방식 유지
- 날짜(`TripDay`)는 항상 `day_number` 오름차순 정렬
- 각 날짜의 Schedule은 `manual` 또는 `time`에 따라 별도 정렬
- `start_time=None`인 일정은 시간순 조회에서 맨 뒤로 배치
- 동일한 시작 시간에는 `order_index`, `id`를 보조 정렬 키로 사용
- 기존 `joinedload()`와 사용자 소유권 검사 유지
- 잘못된 정렬 옵션 422, 다른 사용자 접근 404 확인
- pytest 전체 **68 passed** 확인

---

## 2. 기존 구조의 한계

Day 16에서 다음 API는 정렬 방식을 선택할 수 있었다.

```http
GET /trip-days/{trip_day_id}/schedules?sort_by=time
```

반면 여행 전체를 조회하는 다음 API는 정렬 옵션을 받지 않았다.

```http
GET /trips/{trip_id}/detail
```

따라서 사용자가 여행 전체 화면을 열었을 때도 **수동순 또는 시간순을 선택할 수 있도록** 상세 조회 API를 확장했다.

---

## 3. API 변경

```http
GET /trips/{trip_id}/detail
GET /trips/{trip_id}/detail?sort_by=manual
GET /trips/{trip_id}/detail?sort_by=time
```

| 요청 | 동작 |
| --- | --- |
| 옵션 없음 | `manual` 기본 적용 |
| `sort_by=manual` | `order_index`, `id` 순 |
| `sort_by=time` | `start_time`, `order_index`, `id` 순; 시간 미정은 마지막 |
| `sort_by=random` | 422 응답 |

날짜는 Schedule 정렬 옵션과 무관하게 `day_number` 기준으로 정렬한다.

---

## 4. Router에서 정렬 옵션 받기

파일: `backend/routers/trip.py`

```python
from datetime import time
from typing import Literal

@router.get(
    "/{trip_id}/detail",
    response_model=TripDetailResponse,
)
def get_trip_detail(
    trip_id: int,
    sort_by: Literal["manual", "time"] = "manual",
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ...
```

`Literal["manual", "time"]`으로 허용되는 정렬 방식만 제한한다. 값이 잘못되면 FastAPI의 요청 검증 단계에서 422가 반환된다. 기본값을 `manual`로 설정하여 기존 클라이언트도 정렬 옵션 없이 호출할 수 있다.

---

## 5. 소유권 검사와 eager loading 유지

기존 상세 조회 쿼리는 유지했다.

```python
trip = (
    db.query(Trip)
    .options(
        joinedload(Trip.days)
        .joinedload(TripDay.schedules)
        .joinedload(Schedule.place_info)
    )
    .filter(
        Trip.id == trip_id,
        Trip.user_id == current_user.id,
    )
    .first()
)

if not trip:
    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail="Trip not found",
    )
```

- `Trip.id == trip_id`: 조회할 여행을 지정한다.
- `Trip.user_id == current_user.id`: 로그인 사용자의 여행만 조회한다.
- `joinedload()`: Trip → TripDay → Schedule → Place 관계를 함께 로딩하여 관계 접근 시 반복 조회가 발생하는 문제를 줄인다.
- 결과가 없으면 404를 반환한다. 다른 사용자의 여행 존재 여부도 노출하지 않는다.

---

## 6. TripDay는 날짜 순으로 고정

```python
trip.days.sort(
    key=lambda day: day.day_number
)
```

`sort_by`는 날짜 내부의 Schedule 순서만 바꾸며, TripDay의 날짜 순서는 항상 유지한다.

---

## 7. Schedule의 두 가지 정렬

```python
for day in trip.days:
    if sort_by == "time":
        day.schedules.sort(
            key=lambda schedule: (
                schedule.start_time is None,
                schedule.start_time or time.max,
                schedule.order_index,
                schedule.id,
            )
        )
    else:
        day.schedules.sort(
            key=lambda schedule: (
                schedule.order_index,
                schedule.id,
            )
        )
```

### 수동순 (`manual`)

1. `order_index`: 사용자가 정한 순서
2. `id`: 순서가 같을 때 결과를 일정하게 만드는 보조 기준

### 시간순 (`time`)

1. `schedule.start_time is None`: 시간이 있는 일정이 먼저 오도록 정렬
2. `schedule.start_time or time.max`: 시작 시간이 빠른 순서
3. `order_index`: 같은 시작 시간일 때 수동 순서 사용
4. `id`: 최종 보조 정렬 기준

파이썬의 튜플 정렬은 **왼쪽 값부터 차례로 비교**한다. `False`가 `True`보다 먼저 정렬되므로 `start_time is None` 조건으로 시간이 없는 일정을 맨 뒤에 둘 수 있다.

예시:

| 일정 | 시작 시간 | order_index |
| --- | --- | ---: |
| 쇼핑 | 16:00 | 0 |
| 오사카성 | 09:00 | 1 |
| 점심 | 12:00 | 2 |

- `manual` 결과: **쇼핑 → 오사카성 → 점심**
- `time` 결과: **오사카성 → 점심 → 쇼핑**

시간이 정해지지 않은 일정은 `time` 정렬 시 맨 마지막에 표시한다.

---



# TripCS Day 18 - 사용자별 장소 즐겨찾기 기능

## 1. 오늘 목표

Day 18에서는 사용자가 Google Places 검색 등으로 저장한 `Place`를 즐겨찾기에 등록하고, 이후 다시 조회하거나 삭제할 수 있도록 기능을 구현했다.

완료한 작업:

- `FavoritePlace` 모델 추가
- `favorite_places` 테이블 생성 및 Alembic 마이그레이션
- 사용자와 장소를 연결하는 관계 설계
- `POST /favorites` 등록 API
- `GET /favorites` 내 즐겨찾기 목록 API
- `DELETE /favorites/{place_id}` 삭제 API
- JWT 인증 및 사용자별 데이터 격리
- 사용자별 동일 장소 중복 등록 방지
- `IntegrityError` 처리와 DB 트랜잭션 롤백
- pytest 테스트 10개 추가
- 전체 회귀 테스트 **78 passed**

---

## 2. 즐겨찾기 데이터 구조

기존 `Place` 데이터를 복제하지 않고 `User`와 `Place` 사이에 즐겨찾기 관계를 추가했다.

```text
User (1) ── (N) FavoritePlace (N) ── (1) Place
```

예시:

| id | user_id | place_id |
|---|---|---|
| 1 | 1 | 10 |
| 2 | 1 | 15 |
| 3 | 2 | 10 |

서로 다른 사용자가 같은 장소를 즐겨찾기할 수 있지만, 한 사용자가 같은 장소를 중복 등록할 수는 없다.

---

## 3. FavoritePlace 모델

파일: `backend/models.py`

```python
class FavoritePlace(Base):
    __tablename__ = "favorite_places"

    __table_args__ = (
        UniqueConstraint(
            "user_id",
            "place_id",
            name="uq_favorite_places_user_place",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True, index=True)

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    place_id: Mapped[int] = mapped_column(
        ForeignKey("places.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    user: Mapped["User"] = relationship()
    place: Mapped["Place"] = relationship()
```

### UniqueConstraint

```python
UniqueConstraint("user_id", "place_id", name="uq_favorite_places_user_place")
```

`user_id`와 `place_id`의 **조합**이 중복되지 않도록 DB 수준에서 보호한다.

```text
(1, 10) → 등록 가능
(1, 10) → 중복 불가
(2, 10) → 등록 가능
```

`ondelete="CASCADE"`는 참조하는 사용자 또는 장소가 DB에서 삭제될 때 관련 즐겨찾기 레코드도 함께 삭제하도록 지정한 외래 키 옵션이다.

---


## 4. 자동 테스트

파일: `tests/test_favorite.py`

Swagger 수동 검증 대신 기존 FastAPI `TestClient`와 pytest fixture를 재사용했다. 테스트용 DB를 사용하며, 아래 흐름에서는 실제 Google Places API를 호출하지 않는다.

추가한 테스트 10개:

1. 즐겨찾기 등록 → 201
2. 즐겨찾기 목록 조회 → 200
3. 같은 사용자의 중복 등록 → 409
4. 즐겨찾기 삭제 → 204, 삭제 후 빈 목록
5. 없는 즐겨찾기 삭제 → 404
6. 없는 Place 등록 → 404
7. `place_id=-1` 입력 → 422
8. 인증 없는 목록 조회 → 401
9. 다른 사용자 조회·삭제 차단 → 빈 목록 및 404
10. 서로 다른 사용자가 같은 장소 즐겨찾기 → 모두 201

실행:

```powershell
pytest tests/test_favorite.py -v
pytest -v
```

최종 실행 결과:

```text
78 passed
```

---


# TripCS Day20 - Docker 환경 구축

## 1. 오늘 목표

- Docker Desktop 및 WSL2 설치
- 실제 Redis 서버 연결 및 캐싱 검증
- FastAPI Docker 이미지 빌드
- Docker Compose로 FastAPI, PostgreSQL, Redis 구성
- 테스트 간 Redis 캐시 간섭 해결

## 2. 구현 내용

### Dockerfile

Python 3.12 기반 FastAPI 실행 환경을 구성했다.

```dockerfile
FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY backend/ ./backend/
COPY alembic/ ./alembic/
COPY alembic.ini .

EXPOSE 8000

CMD ["uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

### Docker Compose

| 서비스 | 역할 |
|---|---|
| FastAPI | 백엔드 API 서버 |
| PostgreSQL | 사용자·여행 데이터 저장 |
| Redis | Google Places 검색 결과 캐싱 |

컨테이너 간 통신 주소는 `db:5432`, `redis:6379`로 설정했다. 기존 로컬 PostgreSQL DB를 보호하기 위해 Docker DB에는 별도 포트와 볼륨을 사용했다. `.dockerignore`로 `.env`, `venv`, DB 백업 파일 등을 이미지 빌드에서 제외했다.

## 3. Redis 통합 테스트

실제 Redis 컨테이너에서 다음을 확인했다.

- **Cache Miss:** Google API Mock 호출 후 Redis에 저장
- **Cache Hit:** Google API 재호출 없이 저장된 결과 반환
- **TTL:** 1,800초(30분) 설정 확인


# TripCS Day21 - GitHub Actions CI 자동 테스트

## 1. 목표
- GitHub `main` 브랜치에 Push하거나 Pull Request를 생성하면 pytest 자동 실행
- GitHub Actions에 Python 3.12 및 Redis 테스트 환경 구성
- 로컬과 CI 환경 차이로 발생한 오류 해결

## 2. 구현 내용
- `.github/workflows/test.yml` 작성
- `actions/checkout`, `actions/setup-python`으로 소스 체크아웃 및 Python 환경 구성
- `requirements.txt` 설치 후 `python -m pytest -v` 실행
- Redis 서비스 컨테이너를 사용해 Redis 통합 테스트 실행 환경 구성
- 테스트 DB는 `tests/conftest.py`의 SQLite 인메모리 DB와 FastAPI `get_db` 오버라이드 사용
- CI용 `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET_KEY`, `GOOGLE_PLACES_API_KEY` 등 환경변수 설정

## 3. 발생한 문제와 해결

**문제 1: JWT 테스트 다수 실패**
- 원인: CI에서 `SECRET_KEY`를 설정했지만 실제 코드에서는 `JWT_SECRET_KEY`를 요구함
- 해결: GitHub Actions의 환경변수 이름을 `JWT_SECRET_KEY`로 수정

**문제 2: 회원가입 테스트 실패**
- 원인: CI에는 `SMTP_HOST`가 없어서 회원가입 시 인증 이메일 발송 코드가 오류 발생
- 해결: `tests/test_auth.py`에서 `send_verification_email`을 Mock 처리해 실제 SMTP 접속 없이 검증

## 4. 결과
- 첫 GitHub Actions 실행: **23 passed, 1 failed, 62 errors**
- 설정 수정 후 GitHub Actions 실행: **Success (초록 체크)**
- 로컬 기준 테스트 86개; 수정 후 CI에서 정확히 몇 개가 PASSED였는지는 별도 로그 확인 필요

## 5. 배운 점
- CI(지속적 통합): Push/PR마다 자동으로 테스트해 변경 사항을 검증하는 과정
- 로컬 `.env`에 의존하지 않도록 CI 전용 환경변수를 명시해야 함
- 실제 SMTP 같은 외부 의존성은 단위 테스트에서 Mock으로 분리
- Redis 통합 테스트처럼 실제 서비스가 필요한 테스트는 CI 서비스 컨테이너로 실행

**Day21 핵심:** GitHub Push 후 자동으로 pytest가 실행되는 CI 환경을 구축하고, 로컬과 CI의 환경변수·외부 서비스 차이를 해결했다.


# TripCS Day22 — Redis Rate Limiting

## 1. 목표

Google Places 검색 API의 과도한 호출을 방지하기 위해 **Redis 기반 Rate Limiting** 기능을 구현한다.

## 2. 구현 기능

- **대상 API:** `GET /places/search`
- **제한 기준:** JWT 인증 사용자 ID
- **요청 제한:** 사용자별 60초 동안 최대 20회
- **제한 초과:** HTTP `429 Too Many Requests`
- **재시도 안내:** `Retry-After` 헤더
- **Redis 장애:** 검색을 허용하는 Fail-open 정책
- **검색 캐시 적중 여부와 관계없이** 요청 횟수 계산

## 3. 동작 방식

1. JWT 인증을 통해 사용자 ID를 확인한다.
2. Redis에서 사용자별 요청 횟수를 증가시킨다.
3. 첫 요청에 60초 TTL을 설정한다.
4. 20회 이하라면 장소 검색을 허용한다.
5. 21회부터 HTTP 429와 `Retry-After` 헤더를 반환한다.
6. TTL이 만료되면 카운터가 초기화된다.

### Redis Key 예시

```text
tripcs:rate_limit:places:1
tripcs:rate_limit:places:2
```

### Lua Script

```lua
local count = redis.call('INCR', KEYS[1])

if count == 1 then
    redis.call('EXPIRE', KEYS[1], ARGV[1])
end

local ttl = redis.call('TTL', KEYS[1])

return {count, ttl}
```

Redis Lua Script를 사용해 `INCR`과 `EXPIRE`를 원자적으로 실행한다.

## 4. 수정 파일

| 파일 | 역할 |
|---|---|
| `backend/dependencies/rate_limit.py` | Rate Limiting 로직 |
| `backend/routers/place.py` | 장소 검색 API에 제한 적용 |
| `tests/conftest.py` | Redis Mock 설정 |
| `tests/test_rate_limit.py` | 단위 테스트 7개 |
| `tests/test_rate_limit_integration.py` | 실제 Redis 통합 테스트 |

## 5. 테스트

검증 항목:

- 20회 요청 허용
- 21번째 요청 차단
- `Retry-After` 헤더 반환
- 사용자별 카운터 분리
- TTL 만료 상황 재현
- Redis 장애 시 Fail-open
- 미인증 요청 차단
- 실제 Redis에서 Lua Script 및 TTL 확인

### 실행 명령어

```powershell
python -m pytest tests/test_rate_limit.py -v
python -m pytest tests/test_rate_limit_integration.py -v
python -m pytest -v
```

**로컬 테스트 결과: 94개 통과**

GitHub Actions CI 최종 결과는 별도 확인 필요.

## 6. 배운 점

- Redis를 캐싱뿐 아니라 API 요청 제한에도 활용할 수 있다.
- Lua Script로 여러 Redis 명령을 원자적으로 처리할 수 있다.
- HTTP 429와 `Retry-After`를 통해 클라이언트에게 요청 제한 상태를 전달한다.
- Fail-open 정책은 서비스 가용성을 높이지만 Redis 장애 중에는 요청 제한이 적용되지 않는다.
- Mock 단위 테스트와 실제 Redis 통합 테스트는 검증 목적이 다르다.


# TripCS Day23 — API Logging & Monitoring

## 1. 목표

FastAPI의 모든 HTTP 요청을 추적할 수 있도록 **Logging Middleware**를 구현한다.

API 응답 시간과 상태 코드를 기록하고, 요청마다 고유한 ID를 부여해 장애 분석에 활용한다.

## 2. 구현 기능

- **Request ID:** 요청마다 UUID 생성
- **응답 헤더:** `X-Request-ID` 추가
- **응답 시간:** `time.perf_counter()`로 밀리초 단위 측정
- **구조화된 로그:** JSON 형식 출력
- **HTTP 상태 기록:** 200, 401, 429, 500 등
- **오류 추적:** 처리되지 않은 예외의 종류와 traceback 기록
- **민감정보 보호:** Authorization 헤더와 URL 쿼리스트링 제외

## 3. 처리 흐름

1. HTTP 요청을 Logging Middleware에서 수신한다.
2. UUID를 생성하고 요청 시작 시간을 기록한다.
3. 기존 FastAPI Router에서 요청을 처리한다.
4. 응답 상태 코드와 처리 시간을 수집한다.
5. JSON 로그를 출력한다.
6. 정상적으로 반환된 응답에 `X-Request-ID` 헤더를 추가한다.

## 4. 로그 예시

### 정상 요청

```json
{
  "event": "http_request",
  "request_id": "f7b19d26e91b4a93b6540be0c0a12345",
  "method": "GET",
  "path": "/places/search",
  "status_code": 200,
  "duration_ms": 12.5
}
```

### 처리되지 않은 서버 오류

```json
{
  "event": "http_error",
  "request_id": "f7b19d26e91b4a93b6540be0c0a12345",
  "method": "GET",
  "path": "/places/search",
  "status_code": 500,
  "duration_ms": null,
  "error_type": "ValueError",
  "traceback": "..."
}
```

## 5. 주요 파일

| 파일 | 역할 |
|---|---|
| `backend/middleware/__init__.py` | Middleware 패키지 |
| `backend/middleware/logging.py` | JSON Formatter 및 요청 로깅 |
| `backend/main.py` | Middleware 등록 |
| `tests/test_logging.py` | 로깅 테스트 5개 |

## 6. 테스트

검증 항목:

- 정상 요청의 `X-Request-ID` 헤더
- 요청마다 고유한 ID 생성
- HTTP 429 응답의 Request ID
- JSON 로그 필드 검증
- HTTP 500 오류 로그 및 traceback 기록

```powershell
python -m pytest tests/test_logging.py -v
python -m pytest -v
```

**결과:** 로컬 테스트 통과 및 GitHub Actions CI 성공.

Day23까지 전체 테스트 목표는 99개이며, 정확한 통과 개수는 CI의 pytest 로그에서 확인한다.

## 7. 개선할 점

- 현재 미처리 500 오류 응답에는 `X-Request-ID` 헤더가 없을 수 있다.
- Traceback에 민감정보가 포함되지 않도록 운영 환경에서 로그 필터링을 강화해야 한다.
- 향후 로그 수집 시스템과 모니터링 대시보드를 연동할 수 있다.

## 8. 배운 점

- FastAPI Middleware를 이용해 공통 요청 처리 로직을 분리하는 방법
- JSON 구조화 로깅과 Request ID를 통한 요청 추적
- `time.perf_counter()`를 이용한 응답 시간 측정
- Exception Logging을 통한 서버 장애 원인 분석
- pytest를 이용한 Middleware 동작 자동 검증

# TripCS Day24 — Health Check API

## 1. 목표

FastAPI 서버의 상태와 PostgreSQL·Redis 연결 상태를 확인하는 Health Check API를 구현한다.

## 2. 구현 기능

| API | 역할 | 정상 | 장애 |
|---|---|---|---|
| `GET /health/live` | 서버 자체 HTTP 응답 확인 (Liveness) | `200 OK` | 서버가 응답하지 않을 수 있음 |
| `GET /health/ready` | PostgreSQL·Redis 연결 확인 (Readiness) | `200 OK` | `503 Service Unavailable` |

두 API 모두 JWT 인증 없이 호출할 수 있다.

## 3. 동작 방식

- **Liveness:** 외부 의존성 검사 없이 `{"status": "ok"}` 반환
- **Database:** SQLAlchemy `engine.connect()` 후 `SELECT 1` 실행
- **Redis:** `get_redis_client().ping()` 실행
- **Readiness:** DB와 Redis가 모두 `up`인 경우에만 HTTP 200 반환
- **장애 시:** 문제 서비스는 `down`, 전체 상태는 `degraded`, HTTP 503 반환

### 정상 응답 예시

```json
{
  "status": "ok",
  "services": {
    "database": "up",
    "redis": "up"
  }
}
```

### Redis 장애 응답 예시

```json
{
  "status": "degraded",
  "services": {
    "database": "up",
    "redis": "down"
  }
}
```

## 4. 주요 파일

| 파일 | 역할 |
|---|---|
| `backend/routers/health.py` | Health Check 라우터 |
| `backend/main.py` | Health Router 등록 |
| `tests/test_health.py` | 상태 확인 및 장애 테스트 6개 |

## 5. 테스트

pytest와 `unittest.mock`으로 실제 DB나 Redis를 중단하지 않고 다음 상황을 검증했다.

1. Liveness 정상 응답
2. DB·Redis 모두 정상
3. DB 연결 장애
4. Redis 연결 장애
5. DB·Redis 동시 장애
6. 인증 없이 접근 가능

```powershell
python -m pytest tests/test_health.py -v
python -m pytest -v
```

**결과:** 로컬 테스트 통과 및 GitHub Actions CI 성공. Day24까지 테스트 총 105개 기준.

## 6. 배운 점과 주의사항

- **Liveness**는 서버 프로세스의 응답 가능 여부, **Readiness**는 외부 의존성을 포함한 요청 처리 준비 상태를 확인한다.
- `SELECT 1`, Redis `PING`으로 연결을 간단히 검사할 수 있다.
- 상태 점검 응답에 비밀키·접속 주소 등 민감정보를 포함하지 않는다.
- Day22의 장소 검색은 Redis 장애 시 Fail-open이지만, 현재 Readiness는 Redis 장애를 HTTP 503으로 처리한다. 운영 정책에 따라 Redis를 필수 의존성으로 볼지 결정해야 한다.

# TripCS Day25 — Docker Healthcheck & 장애 복구 검증

## 1. 목표

Docker Compose에서 FastAPI, PostgreSQL, Redis 컨테이너의 상태를 검사하고, 의존 서비스가 준비된 후 API 서버를 실행하도록 구성한다.

## 2. 구현 기능

- PostgreSQL: `pg_isready`로 상태 검사
- Redis: `redis-cli ping`으로 상태 검사
- FastAPI: `/health/ready` HTTP 요청으로 상태 검사
- `depends_on: service_healthy`로 의존 서비스 준비 확인
- `start_period`, `interval`, `timeout`, `retries` 설정
- Redis 장애 및 복구 상황 직접 검증

## 3. Docker Healthcheck 설정

### FastAPI Healthcheck

`compose.yaml`의 `api` 서비스에 추가했다.

```yaml
healthcheck:
  test:
    - CMD
    - python
    - -c
    - "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health/ready', timeout=3)"
  interval: 10s
  timeout: 5s
  retries: 3
  start_period: 20s
```

Python 표준 라이브러리 `urllib.request`를 사용하므로 별도의 `curl` 설치가 필요하지 않다.

### 서비스 기동 순서

```yaml
depends_on:
  db:
    condition: service_healthy
  redis:
    condition: service_healthy
```

PostgreSQL과 Redis가 모두 `healthy` 상태가 된 후 FastAPI 컨테이너를 시작하도록 설정했다.

## 4. 장애 테스트

### Redis 중지

```powershell
docker compose stop redis
docker compose ps -a
```

확인 결과:

| 서비스 | 상태 |
|---|---|
| PostgreSQL | healthy |
| Redis | Exited |
| FastAPI | unhealthy |

### Readiness 응답

```powershell
curl.exe -i http://127.0.0.1:8000/health/ready
```

HTTP 상태 코드: `503 Service Unavailable`

```json
{
  "status": "degraded",
  "services": {
    "database": "up",
    "redis": "down"
  }
}
```

### Redis 복구

```powershell
docker compose start redis
docker compose ps
```

복구 후 PostgreSQL, Redis, FastAPI 모두 `healthy` 상태로 돌아오는 것을 확인했다.

## 5. 주요 개념

| 개념 | 설명 |
|---|---|
| `starting` | 초기 상태 검사 진행 중 |
| `healthy` | Healthcheck 성공 |
| `unhealthy` | 연속 상태 검사 실패 |
| `start_period` | 초기화 중 검사 실패에 대한 유예 기간 |
| `service_healthy` | 의존 서비스 준비 완료 후 시작 |
| HTTP 503 | 서비스가 요청 처리 준비 상태가 아님 |

## 6. 주의사항

- Docker Healthcheck는 장애를 감지하지만 컨테이너를 자동으로 재시작하지는 않는다.
- `depends_on: service_healthy`는 초기 기동 순서를 제어하며, 실행 중 장애를 자동으로 복구하지 않는다.
- Redis 장애 시 장소 검색은 Day22의 Fail-open 정책에 따라 계속 허용될 수 있지만, Day24 Readiness는 503을 반환한다.
- PostgreSQL과 Redis 데이터 볼륨을 보존하기 위해 `docker compose down -v`를 사용하지 않는다.

## 7. 검증 결과

- Docker Compose 설정 검증 성공
- 컨테이너 3개 `healthy` 확인
- Redis 장애 시 FastAPI `unhealthy` 확인
- `/health/ready` HTTP 503 확인
- Redis 복구 후 전체 `healthy` 복귀 확인

GitHub Actions CI는 별도 실행 결과를 확인해야 한다.

## 8. 배운 점

Docker 컨테이너의 실행 상태와 서비스의 실제 준비 상태는 다르다.

Healthcheck와 Readiness API를 연결하면 의존 서비스 장애를 감지할 수 있으며, Docker Compose에서 서비스 시작 순서를 안정적으로 관리할 수 있다.

# TripCS Day26 — Docker Compose 통합 테스트 자동화

## 1. 목표

Day25에서 수동으로 확인한 Docker 컨테이너 상태와 Health Check API를 자동으로 검증한다. 로컬에서는 PowerShell Smoke Test를, GitHub Actions에서는 pytest와 Docker 통합 테스트를 별도 Job으로 실행한다.

## 2. 구현 내용

- 로컬 자동화: `scripts/smoke_test.ps1`
- CI 자동화: `.github/workflows/test.yml`
- Docker Compose 설정 검증 및 서비스 빌드·실행
- PostgreSQL, Redis, FastAPI 컨테이너의 `healthy` 상태 확인
- `/health/live`, `/health/ready` HTTP 응답 검사
- CI 실패 시 컨테이너 로그 수집, 종료 시 컨테이너 정리

## 3. 로컬 Smoke Test

```powershell
.\scripts\smoke_test.ps1
```

실행 순서:

1. `docker compose config --quiet` — YAML 설정 검증
2. `docker compose up -d --build` — 서비스 시작
3. `docker inspect` — `db`, `redis`, `api`의 Healthcheck 확인
4. `Invoke-RestMethod` — Health Check API 응답 확인

검증 결과:

```text
db : healthy
redis : healthy
api : healthy
TripCS Smoke Test PASSED!
```

## 4. GitHub Actions CI

| Job | 검증 내용 |
|---|---|
| `test` | Python 3.12 + Redis 환경에서 기존 pytest 수행 |
| `docker-smoke` | 실제 PostgreSQL·Redis·FastAPI 연동 및 HTTP 검사 |

Docker Job에서는 CI 전용 `.env`를 만들고 다음 명령어로 서비스를 준비한다.

```bash
docker compose config --quiet
docker compose up -d --build --wait --wait-timeout 180
```

`--wait`는 컨테이너가 준비될 때까지 대기하여 초기화 타이밍으로 인한 오류를 줄인다. 이후 서비스별 `healthy` 상태와 두 Health Check 엔드포인트의 응답을 확인한다.

실패 시 진단 로그:

```bash
docker compose logs --tail=100
```

종료 시 정리:

```bash
docker compose down
```

> 데이터 볼륨을 삭제할 수 있는 `docker compose down -v`는 사용하지 않는다.

## 5. 검증 결과

- 로컬 PowerShell Smoke Test: **PASSED**
- GitHub Actions: `test`, `Docker Compose Smoke Test` **두 Job 모두 성공**
- 기존 pytest: Day24 기준 총 105개 테스트가 포함된 자동 검증 구성

## 6. 배운 점

- **Smoke Test:** 주요 기능이 최소한 정상 작동하는지 빠르게 확인
- **Healthcheck:** 실행 중인 컨테이너의 실제 준비 상태 검사
- **CI Job 분리:** pytest 실패와 Docker 통합 장애를 구분
- **`docker compose up --wait`:** 서비스 초기화 완료까지 대기
- **실패 로그 및 정리:** CI 장애 진단과 자원 관리 자동화

## 7. 향후 개선

- 실제 DB 마이그레이션 및 핵심 API 호출을 포함한 통합 테스트
- CI·로컬·운영 환경변수의 안전한 분리
- 장애 복구 시나리오 자동화


# TripCS Day27 — 환경변수 관리 및 보안 강화

## 1. 목표

로컬, Docker, GitHub Actions 환경에서 사용하는 설정을
안전하게 관리하고, 필수 환경변수가 누락됐을 때
명확한 오류가 발생하도록 개선한다.

## 2. 구현 내용

- `.gitignore` 환경변수 파일 제외 규칙 강화
- `.env.example` 템플릿 생성
- `backend/config.py` 환경변수 검증 함수 구현
- JWT 인증 및 토큰 생성에 공통 검증 함수 연결
- 데이터베이스 설정에 공통 검증 함수 연결
- pytest 환경변수 검증 테스트 11개 작성

## 3. 환경변수 파일 보안

`.gitignore`에 다음 규칙을 추가했다.

```gitignore
.env
.env.*
!.env.example
```

실제 비밀정보를 포함하는 `.env`, `.env.production` 등은
Git에서 제외하고, 설정 항목만 포함하는 `.env.example`은
Git에 추가할 수 있도록 구성했다.

```powershell
git ls-files -- .env .env.local .env.production
git check-ignore -v .env
```

현재 `.env`가 Git에서 추적되지 않는 것을 확인했다.

## 4. 환경변수 템플릿

`.env.example`에 다음 설정 항목을 문서화했다.

- DATABASE_URL
- DOCKER_DB_PASSWORD
- REDIS_URL
- JWT_SECRET_KEY
- JWT_ALGORITHM
- JWT_ACCESS_TOKEN_EXPIRE_MINUTES
- GOOGLE_PLACES_API_KEY
- SMTP_HOST / SMTP_PORT
- SMTP_USER / SMTP_PASSWORD / SMTP_FROM
- GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET
- GOOGLE_REDIRECT_URI
- KAKAO_REST_API_KEY / KAKAO_CLIENT_SECRET
- KAKAO_REDIRECT_URI

실제 비밀번호와 API 키 대신 예시 값을 사용했다.

## 5. 공통 환경변수 검증

새 파일: `backend/config.py`

```python
def require_env(name: str) -> str:
    value = os.getenv(name)

    if not value or not value.strip():
        raise ConfigError(
            f"Missing required environment variable: {name}"
        )

    return value
```

핵심 기능:

1. 환경변수 누락 검사
2. 빈 문자열 검사
3. 공백 문자열 검사
4. 실제 비밀정보를 오류 메시지에 포함하지 않음

`validate_environment()`는 DATABASE_URL과
JWT_SECRET_KEY를 필수 설정으로 검사한다.

## 6. 기존 코드와 연결

### JWT 토큰 생성

파일: `backend/services/auth.py`

JWT_SECRET_KEY가 누락된 경우 공통 검증 함수를 사용해
명확한 설정 오류를 발생시키도록 변경했다.

### JWT 인증

파일: `backend/dependencies/auth.py`

- JWT 설정 누락: HTTP 500
- 유효하지 않은 JWT: HTTP 401
- 만료된 JWT: HTTP 401
- 존재하지 않는 사용자: HTTP 401

서버 설정 문제와 사용자 인증 실패를 구분했다.

### 데이터베이스

파일: `backend/database.py`

변경 전:

```python
DATABASE_URL = os.getenv("DATABASE_URL")
```

변경 후:

```python
DATABASE_URL = require_env("DATABASE_URL")
```

필수 설정이 없으면 SQLAlchemy 엔진 생성 이전에
ConfigError가 발생하도록 개선했다.

## 7. 테스트

파일: `tests/test_config.py`

검증 내용:

- 환경변수 정상 조회
- 환경변수 누락
- 빈 문자열
- 공백 문자열
- 필수 환경변수 검증 성공
- JWT 환경변수 누락
- 오류 메시지의 비밀정보 노출 방지
- JWT 비밀키 누락 시 토큰 생성 실패
- 정상 JWT 토큰 생성 및 검증
- DATABASE_URL 정상 조회
- DATABASE_URL 누락

실행 명령:

```powershell
python -m pytest tests/test_config.py -v
python -m pytest -v
```

로컬 테스트 결과:

- 환경변수 테스트: 11개 통과
- 전체 테스트: 116개 통과

## 8. 배운 점

### Fail Fast

필수 설정이 없으면 애플리케이션이 잘못된 상태로
동작하기 전에 명확한 오류를 발생시킨다.

### Secrets Management

실제 비밀번호와 API 키는 Git에 저장하지 않는다.
환경별로 서로 다른 비밀정보를 사용한다.

### Configuration Validation

환경변수 검증 로직을 공통 함수로 분리해 중복을 줄인다.

### Test Isolation

pytest의 monkeypatch를 사용해 실제 `.env` 파일을
변경하지 않고 다양한 환경변수 조건을 테스트한다.

## 9. 향후 개선

- JWT 설정을 단일 설정 객체로 중앙화
- JWT 비밀키 강도 및 허용 알고리즘 검증
- SMTP, OAuth 설정 검증 확대
- 운영 환경에서 Secrets Manager 적용
- Git 기록에 포함된 비밀정보 추가 점검
- GitHub Actions 최종 성공 여부 확인

# TripCS Day28 — Alembic 데이터베이스 마이그레이션 자동화

## 1. 목표

Docker Compose로 애플리케이션을 실행할 때 Alembic 마이그레이션을 자동 적용하고, 마이그레이션이 성공한 경우에만 FastAPI가 시작되도록 구성한다.

또한 로컬 Smoke Test와 GitHub Actions에서 마이그레이션 상태를 검증하여 배포 안정성을 높인다.

## 2. 기존 문제

Day27까지는 Docker Compose에서 다음 서비스만 실행했다.

- PostgreSQL (`db`)
- Redis (`redis`)
- FastAPI (`api`)

하지만 PostgreSQL 컨테이너가 `healthy`여도 실제 애플리케이션에 필요한 테이블과 스키마가 최신이라는 보장은 없다.

기존에는 Alembic 마이그레이션을 별도로 실행해야 했다.

**개선 목표:** DB 준비 → 마이그레이션 성공 → API 시작 순서를 자동으로 보장한다.

## 3. Alembic Revision 확인

로컬 PostgreSQL과 Docker PostgreSQL의 마이그레이션 상태를 확인했다.

```powershell
alembic current
alembic heads
```

Docker 환경에서는 다음 명령을 사용했다.

```powershell
docker compose run --rm --no-deps migrate alembic current
```

확인 결과:

| 환경 | 현재 Revision | 최신 Head |
|---|---|---|
| 로컬 PostgreSQL | `d0bc3e999a80` | `d0bc3e999a80` |
| Docker PostgreSQL | `d0bc3e999a80` | `d0bc3e999a80` |

두 환경 모두 Alembic 기준 최신 Revision이었다.

## 4. Docker Compose에 Migration 서비스 추가

수정 파일: `compose.yaml`

```yaml
migrate:
  build: .
  image: tripcs-api:day20
  env_file:
    - .env
  environment:
    DATABASE_URL: postgresql+psycopg2://postgres:${DOCKER_DB_PASSWORD}@db:5432/trip_planner
    REDIS_URL: redis://redis:6379/0
  command: ["alembic", "upgrade", "head"]
  depends_on:
    db:
      condition: service_healthy
  restart: "no"
```

`migrate` 컨테이너는 PostgreSQL이 준비된 후 `alembic upgrade head`를 실행한다.

마이그레이션이 성공하면 종료 코드 `0`으로 종료된다.

## 5. API 시작 조건 변경

`api` 서비스에 다음 의존성을 추가했다.

```yaml
depends_on:
  db:
    condition: service_healthy
  redis:
    condition: service_healthy
  migrate:
    condition: service_completed_successfully
```

이제 FastAPI는 다음 조건이 충족되어야 시작한다.

1. PostgreSQL Healthcheck 성공
2. Redis Healthcheck 성공
3. Alembic Migration 정상 종료

마이그레이션에 실패하면 API 시작을 방지할 수 있다.

## 6. Docker 실행 및 검증

```powershell
docker compose config --quiet
docker compose up -d --build --wait --wait-timeout 180
docker compose ps -a
docker compose logs migrate --tail=30
```

기대 상태:

| 서비스 | 정상 상태 |
|---|---|
| `db` | healthy |
| `redis` | healthy |
| `migrate` | Exited (0) |
| `api` | healthy |

`migrate`는 일회성 작업 컨테이너이므로 `Exited (0)`이 정상이다.

## 7. PowerShell Smoke Test 개선

수정 파일: `scripts/smoke_test.ps1`

기존에는 DB, Redis, API 컨테이너의 Healthcheck와 HTTP API 응답만 확인했다.

Day28에서는 Migration 컨테이너의 실행 결과도 확인하도록 확장했다.

```powershell
$migrateContainerId = [string](
    docker compose ps -a -q migrate
)

$migrateContainerId = $migrateContainerId.Trim()

if (-not $migrateContainerId) {
    throw "Migration container not found"
}

$migrateStatus = (
    docker inspect `
        --format '{{.State.Status}}' `
        $migrateContainerId
).Trim()

$migrateExitCode = (
    docker inspect `
        --format '{{.State.ExitCode}}' `
        $migrateContainerId
).Trim()

if (
    $migrateStatus -ne "exited" -or
    $migrateExitCode -ne "0"
) {
    throw "Alembic migration failed"
}
```

실행:

```powershell
.\scripts\smoke_test.ps1
```

로컬 테스트 결과:

```text
db : healthy
redis : healthy
api : healthy

migrate : exited (exit 0)

TripCS Smoke Test PASSED!
```

## 8. GitHub Actions CI 확장

수정 파일: `.github/workflows/test.yml`

기존의 `test`, `docker-smoke` Job 구조를 유지하면서 다음 두 검증을 추가했다.

### Migration 컨테이너 종료 상태 검사

```bash
container_id=$(docker compose ps -a -q migrate)

status=$(docker inspect \
  --format '{{.State.Status}}' \
  "$container_id")

exit_code=$(docker inspect \
  --format '{{.State.ExitCode}}' \
  "$container_id")

if [ "$status" != "exited" ] || [ "$exit_code" != "0" ]; then
  exit 1
fi
```

### Alembic Revision 일치 여부 검사

```bash
current=$(docker compose run --rm --no-deps migrate alembic current -q)
head=$(docker compose run --rm --no-deps migrate alembic heads -q)

if [ -z "$current" ] || [ -z "$head" ] || [ "$current" != "$head" ]; then
  exit 1
fi
```

CI 환경에서 마이그레이션 성공 여부와 DB Revision 상태를 모두 검증하도록 구성했다.

**검증 상태:** GitHub Actions 설정은 작성했으며 최종 실행 결과 확인이 필요하다.

## 9. 핵심 개념

### Database Migration

데이터베이스 테이블 및 컬럼 변경 이력을 버전으로 관리하는 방법이다.

### `alembic upgrade head`

현재 데이터베이스에 아직 적용되지 않은 마이그레이션을 최신 Revision까지 적용한다.

### `service_completed_successfully`

의존 서비스가 종료 코드 `0`으로 성공적으로 완료되어야 다음 서비스를 시작하도록 하는 Docker Compose 조건이다.

### `Exited (0)`

작업 컨테이너가 정상적으로 실행을 완료했다는 의미다. 서버 컨테이너의 `healthy`와는 다르다.

### Current vs Head

- Current: DB에 적용된 Revision
- Head: 코드에 정의된 최신 Revision

두 값이 일치하면 해당 Revision 기준으로 최신 상태다.

## 10. 테스트 결과

- 로컬 Alembic Revision 확인: 성공
- Docker Alembic Revision 확인: 성공
- Docker Compose 자동 Migration: 성공
- Migration 완료 후 FastAPI 실행: 성공
- PowerShell Smoke Test: 통과
- GitHub Actions 최종 검증: 확인 필요

기존 pytest 테스트는 116개이며, Day28에서 새로운 pytest 테스트를 추가하지는 않았다.

## 11. 향후 개선

- 마이그레이션이 실패하는 상황을 자동 테스트
- 신규 PostgreSQL 볼륨에서 초기 Migration 검증
- 여러 Alembic Head가 존재하는 경우 대응
- 실제 DB 테이블 및 스키마 일치 여부 검사 강화
- 배포 전 데이터베이스 백업 및 복구 절차 마련


# TripCS Day29 — Docker 컨테이너 보안 강화

## 1. 목표

FastAPI와 Alembic Migration 컨테이너의 불필요한 실행 권한을 제거하고, Docker 보안 설정을 자동으로 검증한다.

기존 PostgreSQL, Redis, FastAPI, Alembic 기능은 그대로 유지하면서 컨테이너 보안을 강화한다.

## 2. 기존 문제

기존 Dockerfile에는 실행 사용자를 지정하는 `USER` 명령이 없었다.

실제 확인 결과:

```text
uid=0(root) gid=0(root) groups=0(root)
```

FastAPI와 Alembic이 모두 root 사용자로 실행되고 있었다.

또한 컨테이너에 필요한 권한만 제한하는 설정이 없어 공격 발생 시 불필요한 권한으로 동작할 위험이 있었다.

## 3. Dockerfile 비-root 사용자 적용

수정 파일: `Dockerfile`

```dockerfile
FROM python:3.12-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

COPY requirements.txt .

RUN pip install --no-cache-dir -r requirements.txt

RUN groupadd --system appgroup \
    && useradd --system \
        --gid appgroup \
        --create-home \
        appuser

COPY --chown=appuser:appgroup backend/ ./backend/
COPY --chown=appuser:appgroup alembic/ ./alembic/
COPY --chown=appuser:appgroup alembic.ini .

USER appuser

EXPOSE 8000

CMD ["uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

주요 변경 사항:

- `appgroup`, `appuser` 생성
- `COPY --chown`으로 애플리케이션 파일 소유권 지정
- `USER appuser`로 비-root 실행
- `.pyc` 생성 방지 및 Python 로그 버퍼링 비활성화

## 4. Docker 빌드 컨텍스트 보안

수정 파일: `.dockerignore`

주요 제외 대상:

- Python 가상환경: `venv/`, `.venv/`
- 캐시: `__pycache__/`, `*.pyc`
- Git 내부 정보: `.git/`
- 환경변수: `.env`, `.env.*`
- 로컬 DB, 백업 및 로그 파일

`.dockerignore`는 Docker 이미지 빌드 시 불필요하거나 민감한 파일이 빌드 컨텍스트에 포함되지 않도록 한다.

`.gitignore`와 `.dockerignore`는 역할이 다르며 별도로 관리해야 한다.

## 5. Docker Compose 권한 최소화

수정 파일: `compose.yaml`

FastAPI와 Alembic 서비스에 다음 설정을 적용했다.

```yaml
cap_drop:
  - ALL
security_opt:
  - no-new-privileges:true
```

### cap_drop: ALL

컨테이너에 기본으로 부여되는 Linux Capability를 모두 제거한다.

### no-new-privileges

프로세스가 실행 중 `exec` 등의 동작으로 추가 권한을 얻지 못하도록 제한한다.

PostgreSQL과 Redis는 초기화 및 데이터 볼륨 권한에 영향을 줄 수 있으므로 이번 단계에서는 변경하지 않았다.

## 6. 보안 설정 검증

### 실행 사용자 확인

```powershell
docker compose exec api id

docker compose run --rm --no-deps migrate id
```

두 서비스가 비-root 사용자 `appuser`로 실행되는지 확인한다.

### Linux Capability 확인

```powershell
docker compose exec api sh -c 'grep CapEff /proc/1/status'
```

정상 결과:

```text
CapEff: 0000000000000000
```

유효 Linux Capability가 없음을 의미한다.

### NoNewPrivs 확인

```powershell
docker compose exec api sh -c 'grep NoNewPrivs /proc/1/status'
```

정상 결과:

```text
NoNewPrivs: 1
```

추가 권한 획득 방지 설정이 활성화되었음을 의미한다.

### Migration 컨테이너 검사

```powershell
docker compose run --rm --no-deps migrate sh -c 'grep CapEff /proc/1/status; grep NoNewPrivs /proc/1/status'
```

Windows PowerShell에서 중첩 따옴표와 파이프 문자 처리 문제를 피하기 위해 `grep` 명령을 분리했다.

## 7. GitHub Actions 보안 검사

수정 파일: `.github/workflows/test.yml`

기존 `docker-smoke` Job에 `Verify container security` 단계를 추가했다.

검사 내용:

1. API 컨테이너가 비-root UID로 실행되는지 확인
2. `CapEff`가 0인지 확인
3. `NoNewPrivs`가 1인지 확인
4. Alembic Migration 컨테이너에도 같은 조건 적용

조건을 만족하지 않으면 명령이 종료 코드 1을 반환해 CI Job이 실패하도록 구성했다.

또한 보안 검사는 컨테이너가 실행 중일 때 수행하고, `Stop containers` 단계는 맨 마지막에 실행하도록 순서를 수정했다.

**GitHub Actions 최종 통과 여부는 추가 확인이 필요하다.**

## 8. 테스트 결과

| 테스트 | 결과 |
|---|---|
| FastAPI 비-root 실행 | 통과 |
| Alembic 비-root 실행 | 통과 |
| CapEff 검사 | 통과 |
| NoNewPrivs 검사 | 통과 |
| Docker Compose Smoke Test | 통과 |
| 전체 pytest 116개 | 통과 |
| GitHub Actions 최종 실행 | 확인 필요 |

## 9. 배운 점

### Least Privilege (최소 권한 원칙)

서비스는 정상 동작에 필요한 최소한의 권한으로 실행해야 한다.

### Non-root Container

애플리케이션을 root가 아닌 전용 사용자로 실행해 불필요한 권한을 줄인다.

### Linux Capabilities

root 권한을 더 작은 단위로 나누어 관리하는 Linux 보안 기능이다.

### No New Privileges

프로세스가 실행 중 추가 권한을 획득하지 못하도록 제한하는 보안 설정이다.

### CI Security Validation

보안 설정을 문서로만 관리하지 않고, GitHub Actions에서 실제 컨테이너 상태를 자동 검사한다.

## 10. 향후 개선

- Docker 이미지 취약점 스캔
- 이미지 버전 및 Digest 고정
- 읽기 전용 루트 파일시스템 적용 검토
- 컨테이너 리소스 제한
- 운영 환경의 비밀정보 관리 강화
- 배포 환경별 보안 정책 분리

# Day30 — Docker 이미지 취약점 스캔 및 CI 보안 자동화

## 1. 학습 목표

Docker 이미지에 포함된 OS 패키지와 Python 라이브러리의 알려진 취약점을 검사하고, 발견된 취약점을 개선한다.

Trivy를 GitHub Actions에 통합해 수정 가능한 HIGH / CRITICAL 취약점이 발견되면 CI가 자동으로 실패하도록 구성한다.

### 핵심 기술

- Docker / Dockerfile
- Trivy
- GitHub Actions
- Python 패키지 의존성 관리
- JWT 인증 라이브러리 마이그레이션
- Debian OS 보안 패치

---

## 2. 문제 상황

기존 TripCS는 다음과 같은 보안 조치를 적용하고 있었다.

- 비-root 사용자로 컨테이너 실행
- Linux Capability 제거
- `no-new-privileges` 설정
- Docker Compose 헬스체크
- Alembic 마이그레이션 자동화
- Docker Smoke Test 및 CI 검증

하지만 컨테이너의 실행 권한을 제한하더라도 이미지 내부에 취약한 패키지가 존재할 수 있다.

이를 해결하기 위해 Trivy를 도입했다.

## 3. 최초 취약점 스캔 결과

`tripcs-api:day30` 이미지에 대한 최초 HIGH / CRITICAL 스캔 결과:

| 분류 | HIGH | CRITICAL | 합계 |
|---|---:|---:|---:|
| Debian OS | 48 | 0 | 48 |
| Python 패키지 | 7 | 2 | 9 |
| **전체** | **55** | **2** | **57** |

대표 취약점:

| 패키지 | 취약점 | 대응 |
|---|---|---|
| certifi | CRITICAL | 수정 버전 업데이트 |
| dnspython | HIGH | 수정 버전 업데이트 |
| pyasn1 | HIGH | 수정 버전 업데이트 후 의존성 정리 |
| python-jose | CRITICAL | PyJWT로 교체 |
| ecdsa | HIGH | 불필요한 의존성 제거 |
| zlib1g | HIGH | Debian 보안 패치 |

*취약점 건수는 해당 시점의 Trivy 탐지 결과이며, 동일 CVE가 여러 패키지에 보고될 수 있다.*

---

## 4. Python 의존성 취약점 해결

### 4.1 수정 버전 적용

`requirements.txt`에서 취약한 라이브러리를 업데이트했다.

```text
certifi==2026.10.18
dnspython==2.9.2
```

패키지 설치 후 다음 명령으로 의존성 충돌을 확인했다.

```powershell
python -m pip install -r requirements.txt
python -m pip check
```

### 4.2 python-jose에서 PyJWT로 전환

기존 JWT 구현은 `python-jose`에 의존하고 있었다.

```python
from jose import jwt
```

Trivy에서 `python-jose`와 해당 의존성인 `ecdsa`의 취약점이 발견되었다.

이에 따라 JWT 인증 라이브러리를 PyJWT로 변경했다.

```python
import jwt
from jwt.exceptions import InvalidTokenError
```

`requirements.txt`에서는 다음 패키지를 제거했다.

```text
python-jose
ecdsa
rsa
pyasn1
```

그리고 다음 패키지를 추가했다.

```text
PyJWT==2.15.1
```

JWT 생성 시 기존의 `sub`, `exp` 클레임과 HS256 서명 방식을 유지하고, 토큰 검증에서는 허용 알고리즘을 명시했다.

```python
payload = jwt.decode(
    token,
    secret_key,
    algorithms=["HS256"],
)
```

JWT 검증 오류는 `InvalidTokenError`로 처리했다.

### 4.3 인증 보안 테스트

JWT 라이브러리 전환 후 다음 시나리오를 테스트 대상으로 추가했다.

- 만료된 JWT 거부
- 허용하지 않은 서명 알고리즘 거부

기존 인증 기능에 회귀 문제가 발생하지 않도록 전체 테스트도 실행 대상으로 포함했다.

---

## 5. Debian OS 취약점 해결

최초 스캔에서는 Debian 13.7 기반 이미지의 OS 패키지에서도 취약점이 발견되었다.

수정 가능한 취약점 가운데 `zlib1g`의 `CVE-2026-85091`을 확인했다.

Dockerfile에 다음 보안 패치 단계를 추가했다.

```dockerfile
RUN apt-get update \
    && apt-get install -y --no-install-recommends --only-upgrade zlib1g \
    && rm -rf /var/lib/apt/lists/*
```

이 과정에서 다음 원칙을 적용했다.

- 수정 가능한 OS 패키지를 선택적으로 업데이트
- 불필요한 추천 패키지 설치 방지
- APT 패키지 목록 정리
- 기존 비-root 컨테이너 보안 설정 유지

이미지 재빌드 후 Trivy로 취약점 해결 여부를 재검증했다.

---

## 6. GitHub Actions 보안 스캔 자동화

파일 위치:

```text
.github/workflows/security.yml
```

보안 검사 파이프라인:

```text
Git Push / Pull Request
        |
        v
Docker Image Build
        |
        v
Trivy Full Vulnerability Report
        |
        v
Trivy Security Gate
        |
        +-- PASS: 차단 대상 취약점 0건
        |
        +-- FAIL: 차단 대상 취약점 1건 이상
```

### 6.1 전체 취약점 보고서

```yaml
- name: Trivy Full Vulnerability Report
  uses: aquasecurity/trivy-action@v0.36.0
  with:
    scan-type: image
    image-ref: tripcs-api:day30
    scanners: vuln
    format: table
    severity: HIGH,CRITICAL
    vuln-type: os,library
    ignore-unfixed: false
    exit-code: '0'
```

전체 보고서는 수정 버전 제공 여부와 관계없이 HIGH / CRITICAL 취약점을 표시한다.

취약점이 발견되어도 이 단계 자체는 실패 처리하지 않는다.

### 6.2 CI 보안 게이트

```yaml
- name: Trivy Security Gate
  uses: aquasecurity/trivy-action@v0.36.0
  with:
    scan-type: image
    image-ref: tripcs-api:day30
    scanners: vuln
    format: table
    severity: HIGH,CRITICAL
    vuln-type: os,library
    ignore-unfixed: true
    exit-code: '1'
    skip-setup-trivy: true
```

보안 게이트는 수정 버전이 존재하는 HIGH / CRITICAL 취약점을 중심으로 검사하며, 차단 대상이 발견되면 CI를 실패시킨다.

수정 버전이 없는 취약점도 별도의 전체 보고서를 통해 관리한다.

---

## 7. 개선 결과

| 항목 | 최초 검사 | 최종 제공된 검사 로그 |
|---|---:|---:|
| Debian OS 취약점 | 48 | 0 |
| Python 취약점 | 9 | 0 |
| HIGH | 55 | 0 |
| CRITICAL | 2 | 0 |
| **전체** | **57** | **0** |

최신 Trivy 로그에서 스캔 대상 이미지의 HIGH / CRITICAL 취약점이 0건으로 보고되었다.

### 해석 시 주의점

취약점 0건은 해당 검사 시점, 데이터베이스, 이미지 및 심각도 필터에서 탐지된 항목이 0건임을 의미한다.

모든 보안 위험이 제거되었다는 뜻은 아니다.

Trivy 데이터베이스가 갱신되면 기존 이미지에서도 새로운 취약점이 발견될 수 있다.

---

## 8. 검증 명령어

### Python 테스트

```powershell
python -m pip check
python -m pytest -v
```

### Docker 이미지 빌드

```powershell
docker build --pull --no-cache -t tripcs-api:day30 .
```

### Docker 통합 테스트

```powershell
.\scripts\smoke_test.ps1
```

### 패키지 확인

```powershell
docker run --rm --entrypoint python tripcs-api:day30 -m pip list
```

### GitHub Actions 검증

GitHub Actions에서 다음 워크플로의 최종 상태를 확인한다.

- TripCS Tests
- TripCS Security Scan

---

## 9. 배운 점

### 9.1 컨테이너 보안과 이미지 보안은 다르다

비-root 실행, Capability 제거 등의 조치는 컨테이너의 실행 권한을 제한한다.

반면 취약점 스캔은 이미지 내부 패키지에 알려진 보안 문제가 있는지 확인한다.

두 방식은 서로 보완적이다.

### 9.2 보안 스캔 결과를 실제 수정 작업과 연결해야 한다

취약점 개수를 확인하는 것만으로는 충분하지 않다.

영향받는 패키지, 설치 버전, 수정 가능 여부를 분석하고, 패치 후 다시 검사해야 한다.

### 9.3 취약한 의존성은 라이브러리 교체로도 해결할 수 있다

`python-jose`에서 `PyJWT`로 전환하면서 불필요해진 의존성도 제거했다.

라이브러리 교체 시에는 토큰 생성, 검증, 예외 처리와 기존 인증 테스트를 함께 점검해야 한다.

### 9.4 CI 보안 게이트는 취약점 재유입 방지에 도움이 된다

새로운 코드 또는 의존성이 추가될 때도 GitHub Actions가 이미지를 검사한다.

이를 통해 수정 가능한 심각한 취약점이 포함된 변경을 자동으로 탐지할 수 있다.

---

## 10. 향후 개선 사항

- 외부 GitHub Action을 검증된 커밋 SHA로 고정
- Trivy 스캐너 버전 주기적 업데이트
- LOW / MEDIUM 취약점까지 포함한 정기 보고서
- SARIF 보고서를 통한 GitHub 보안 결과 관리
- 새롭게 공개되는 CVE에 대비한 정기 보안 스캔
- 운영 이미지에서 개발 및 테스트 전용 패키지 분리

---

# Day31 — GitHub Actions + GHCR Docker 이미지 자동 배포

## 1. 학습 목표

GitHub Actions를 활용해 테스트와 보안 검사를 통과한 Docker 이미지를 GitHub Container Registry(GHCR)에 자동으로 게시한다.

게시된 이미지를 로컬 환경에서 Pull하여 Docker Compose로 실행하고, API와 인프라 서비스가 정상적으로 동작하는지 검증한다.

### 핵심 기술

- GitHub Actions
- Docker Buildx
- GitHub Container Registry (GHCR)
- Docker Compose
- GitHub Actions `GITHUB_TOKEN`
- Trivy 보안 게이트
- Docker 이미지 태그 및 Digest

---

## 2. 문제 상황

Day30까지 TripCS는 다음 CI 기능을 구현했다.

- Python pytest 자동 실행
- PostgreSQL / Redis / API 통합 테스트
- Docker Compose Smoke Test
- Alembic 마이그레이션 검증
- Trivy 이미지 취약점 스캔
- HIGH / CRITICAL 취약점 보안 게이트

그러나 테스트와 보안 검사를 통과한 이미지를 별도로 게시하는 자동화는 없었다.

개발 환경마다 Docker 이미지를 직접 빌드한다면 빌드 결과의 일관성과 배포 버전 추적이 어려워질 수 있다.

이를 해결하기 위해 GHCR 기반 Docker 이미지 게시 파이프라인을 구축했다.

---

## 3. 전체 CI/CD 흐름

```text
Git Push (main)
       |
       +-------------------+
       |                   |
       v                   v
 Python Tests       Docker Security Gate
       |                   |
       +---------+---------+
                 |
         Both jobs succeed
                 |
                 v
        Docker Image Build
                 |
                 v
        GitHub Container Registry
                 |
                 v
       Docker Pull / Run 검증
```

Pull Request에서는 테스트와 보안 검사를 실행하되, GHCR 게시 Job은 실행하지 않도록 구성했다.

`main` 브랜치 Push에서 두 검증 Job이 모두 성공해야 이미지가 게시된다.

---

## 4. GitHub Container Registry란?

GHCR은 GitHub에서 제공하는 컨테이너 이미지 저장소다.

일반적인 Docker 이미지 저장소와 마찬가지로 이미지를 Push하거나 Pull할 수 있다.

TripCS에서 사용한 이미지 주소:

```text
ghcr.io/jinh03/trip_planner:latest
```

구성 요소:

| 요소 | 의미 |
|---|---|
| `ghcr.io` | GitHub Container Registry |
| `jinh03` | GitHub 소유자 |
| `trip_planner` | 이미지 패키지 이름 |
| `latest` | 이미지 태그 |

이미지를 GitHub에 게시하면 개발 환경 외에도 인증 및 접근 권한이 허용된 다른 환경에서 동일한 이미지를 내려받아 실행할 수 있다.

---

## 5. GitHub Actions 게시 워크플로

파일 위치:

```text
.github/workflows/publish.yml
```

### 5.1 Python 테스트

Python 3.12와 Redis 서비스 컨테이너를 준비한 뒤 의존성을 설치하고 pytest를 실행한다.

```yaml
- name: Install dependencies
  run: |
    python -m pip install -r requirements.txt
    python -m pip check

- name: Run pytest
  run: python -m pytest -v
```

### 5.2 Docker 보안 검사

Docker 이미지를 빌드한 뒤 Trivy를 실행한다.

```yaml
- name: Trivy Security Gate
  uses: aquasecurity/trivy-action@v0.36.0
  with:
    image-ref: tripcs-api:day31
    scan-type: image
    scanners: vuln
    severity: HIGH,CRITICAL
    vuln-type: os,library
    ignore-unfixed: true
    exit-code: '1'
```

수정 가능한 HIGH / CRITICAL 취약점이 발견되면 보안 검사 Job이 실패한다.

### 5.3 검증 성공 후 게시

```yaml
publish:
  name: Publish Image to GHCR
  runs-on: ubuntu-latest

  needs: [test, security]

  if: github.event_name == 'push' && github.ref == 'refs/heads/main'

  permissions:
    contents: read
    packages: write
```

`needs`로 두 선행 Job의 성공을 요구한다.

또한 `if` 조건으로 `main` 브랜치 Push에 대해서만 이미지를 게시하도록 제한했다.

### 5.4 GHCR 로그인

```yaml
- name: Login to GHCR
  uses: docker/login-action@v4
  with:
    registry: ghcr.io
    username: ${{ github.actor }}
    password: ${{ secrets.GITHUB_TOKEN }}
```

GitHub Actions가 제공하는 `GITHUB_TOKEN`을 이용해 Registry에 인증한다.

패키지 게시에 필요한 `packages: write` 권한은 게시 Job에만 부여했다.

### 5.5 Docker 이미지 게시

```yaml
- name: Build and push Docker image
  uses: docker/build-push-action@v7
  with:
    context: .
    push: true
    tags: |
      ${{ env.IMAGE_NAME }}:latest
      ${{ env.IMAGE_NAME }}:sha-${{ github.sha }}
    labels: |
      org.opencontainers.image.source=${{ github.server_url }}/${{ github.repository }}
      org.opencontainers.image.revision=${{ github.sha }}
```

두 종류의 이미지 태그를 생성한다.

- `latest`: 가장 최근 게시된 이미지를 가리키는 이동 가능한 태그
- `sha-<commit>`: 이미지가 생성된 Git 커밋을 추적하기 위한 태그

보안과 재현성이 중요한 배포에서는 이동 가능한 `latest`보다 특정 SHA 태그나 이미지 Digest 사용을 권장한다.

---

## 6. GitHub Actions 실행 결과

실제 워크플로 실행에서 다음 세 Job이 모두 성공했다.

| Job | 결과 | 실행 시간 |
|---|---|---:|
| Python Tests | 성공 | 38초 |
| Docker Security Gate | 성공 | 47초 |
| Publish Image to GHCR | 성공 | 39초 |

Docker Build summary에서도 빌드가 `completed`로 표시되었다.

---

## 7. GHCR 이미지 Pull 검증

로컬 PowerShell에서 다음 명령을 실행했다.

```powershell
docker pull ghcr.io/jinh03/trip_planner:latest
```

실제 결과:

```text
Status: Downloaded newer image for ghcr.io/jinh03/trip_planner:latest
```

확인된 이미지 Digest:

```text
sha256:0bba3e5b0750f7ba9332d40230ec425ed2ab5bbdeeffafaa6fabecd86316256f
```

Digest는 콘텐츠를 식별하는 데 사용되며, `latest` 태그와 달리 특정 이미지 콘텐츠를 가리키는 데 활용할 수 있다.

### 이미지 내부 패키지 검증

```powershell
docker run --rm --entrypoint python ghcr.io/jinh03/trip_planner:latest -m pip show PyJWT
```

결과:

```text
Name: PyJWT
Version: 2.15.1
```

기존 취약 패키지 확인:

```powershell
docker run --rm --entrypoint python ghcr.io/jinh03/trip_planner:latest -m pip show python-jose
```

결과:

```text
WARNING: Package(s) not found: python-jose
```

따라서 게시된 이미지에 PyJWT가 설치되었고 기존 `python-jose`가 포함되지 않았음을 확인했다.

---

## 8. GHCR 이미지 실행 검증

기존 `compose.yaml`의 PostgreSQL, Redis, 환경변수, 보안 설정을 재사용하면서 API와 마이그레이션 이미지만 GHCR 이미지로 변경했다.

### compose.ghcr.yaml

```yaml
services:
  api:
    image: ghcr.io/jinh03/trip_planner:latest

  migrate:
    image: ghcr.io/jinh03/trip_planner:latest
```

### Docker Compose 실행

```powershell
docker compose -f compose.yaml -f compose.ghcr.yaml up -d --no-build --force-recreate --wait --wait-timeout 180
```

`--no-build` 옵션을 사용해 로컬 Dockerfile을 다시 빌드하지 않고 Pull한 GHCR 이미지를 실행했다.

### 컨테이너 상태

| 서비스 | 실행 이미지 | 결과 |
|---|---|---|
| API | GHCR 이미지 | Healthy |
| Migrate | GHCR 이미지 | Exited (0) |
| PostgreSQL | postgres:18 | Healthy |
| Redis | redis:7-alpine | Healthy |

Alembic 마이그레이션 서비스가 종료 코드 0으로 완료되었고 API 컨테이너도 정상 상태로 실행되었다.

---

## 9. API Healthcheck 검증

다음 명령을 실행했다.

```powershell
Invoke-RestMethod http://127.0.0.1:8000/health/live
Invoke-RestMethod http://127.0.0.1:8000/health/ready
```

두 엔드포인트 모두 다음 상태를 반환했다.

```text
status
------
ok
```

이를 통해 GHCR에서 내려받은 이미지로 실행한 API가 정상적으로 응답함을 확인했다.

---

## 10. 배운 점

### 10.1 CI와 CD의 차이

CI는 코드 변경에 대한 테스트와 검증을 자동화한다.

CD는 검증된 결과물을 게시하거나 배포하는 과정을 자동화한다.

Day31에서는 이미지 Registry 게시를 자동화했으며, 실제 운영 서버 배포는 다음 단계의 과제로 남겼다.

### 10.2 보안 검사와 이미지 게시 순서

테스트 또는 보안 검사가 실패했다면 이미지를 게시하지 않아야 한다.

`needs: [test, security]`를 통해 선행 검증이 실패한 경우 게시 Job을 실행하지 않도록 구성했다.

### 10.3 이미지 태그와 Digest

`latest`는 최신 버전을 가리키기 편리하지만 시간이 지나면 다른 이미지로 변경될 수 있다.

Git SHA 기반 태그는 변경 이력을 추적하기 좋다.

Digest는 특정 이미지 콘텐츠를 식별하는 데 사용하며 재현 가능한 배포에 유용하다.

### 10.4 Build 성공과 실행 성공은 다르다

이미지가 정상 빌드되었다고 해서 실제 실행까지 성공한다는 보장은 없다.

따라서 GHCR에서 이미지를 Pull하고, Compose로 실행한 뒤 DB, Redis, 마이그레이션, API Healthcheck까지 확인했다.

---

# Day32 — AWS EC2 Deployment & Automated CI/CD

## 1. 학습 목표

- AWS EC2 기반 백엔드 서버 구축
- SSH 원격 접속 및 Linux 서버 운영
- Docker Engine 및 Docker Compose 설치
- 운영 환경 전용 Docker Compose 구성
- GHCR 이미지 기반 배포
- SSH Port Forwarding을 통한 안전한 API 접근
- Bash 기반 배포 및 롤백 스크립트 구현
- Build Once 기반 CI 파이프라인 개선
- 컨테이너 OS 보안 취약점 대응
- systemd 기반 Pull 방식 CD 자동화
- Git Push부터 AWS 배포까지 통합 검증

## 2. 기술 스택

| Technology | Purpose |
|---|---|
| AWS EC2 | 클라우드 서버 인프라 |
| Ubuntu 26.04.1 LTS | Linux 서버 운영체제 |
| SSH | 원격 서버 접속 |
| Docker Engine 29.10.1 | 컨테이너 실행 |
| Docker Compose v5.8.1 | 멀티 컨테이너 관리 |
| FastAPI | 백엔드 API |
| PostgreSQL 18 | 관계형 데이터베이스 |
| Redis 7 | 캐싱 및 Rate Limiting |
| Alembic | 데이터베이스 마이그레이션 |
| GitHub Actions | CI 파이프라인 |
| GHCR | 컨테이너 이미지 저장소 |
| Trivy | 컨테이너 보안 검사 |
| Bash | 배포 및 롤백 자동화 |
| systemd | 배포 서비스 및 타이머 관리 |

## 3. AWS EC2 인프라 구축

AWS 시드니 리전에 TripCS 백엔드 서버를 구축했다.

### Infrastructure Configuration

- Instance Name: tripcs-server
- Region: ap-southeast-2
- OS: Ubuntu 26.04.1 LTS
- Architecture: x86_64
- Storage: EBS
- Authentication: SSH RSA Key Pair
- Account Plan: AWS Free Plan

SSH 접속은 개인 IP를 기준으로 제한하도록 구성했으며, FastAPI, PostgreSQL, Redis 포트를 인터넷에 직접 공개하지 않는 구조를 적용했다.

## 4. SSH 개인키 권한 문제 해결

Windows에서 최초 SSH 접속 시 다음 오류가 발생했다.

```text
WARNING: UNPROTECTED PRIVATE KEY FILE!
Permissions are too open.
Permission denied (publickey).
```

### Root Cause

SSH 개인키 파일에 다른 Windows 사용자 그룹의 접근 권한이 부여되어 OpenSSH가 개인키 사용을 거부했다.

### Solution

Windows icacls 명령어를 사용하여 개인키 파일의 상속 권한과 불필요한 그룹 권한을 제거했다.

현재 사용자에게 필요한 읽기 권한을 부여한 이후 SSH 접속에 성공했다.

### Result

- 개인키 접근 권한 제한
- SSH 공개키 인증 성공
- Ubuntu 서버 원격 접속 성공

## 5. Docker 운영 환경 구축

Ubuntu 서버에 Docker Engine과 Docker Compose Plugin을 설치했다.

```bash
sudo docker --version
sudo docker compose version
sudo docker run --rm hello-world
```

### Verification

```text
Docker version 29.10.1
Docker Compose version v5.8.1

Hello from Docker!
```

Docker 이미지 다운로드 및 컨테이너 실행을 검증했다.

Docker 그룹에 일반 사용자를 추가하지 않고 기존 sudo 권한을 이용하여 Docker 명령을 실행하도록 구성했다.

## 6. 운영용 환경변수 관리

운영 서버에서는 개발 환경과 분리된 .env 파일을 생성했다.

- DOCKER_DB_PASSWORD
- JWT_SECRET_KEY
- JWT_ALGORITHM
- JWT_ACCESS_TOKEN_EXPIRE_MINUTES
- REDIS_URL
- GOOGLE_PLACES_API_KEY
- TRIPCS_IMAGE

OpenSSL을 사용하여 DB 비밀번호와 JWT Secret을 무작위로 생성했다.

```bash
openssl rand -hex 24
openssl rand -hex 32
```

환경변수 파일에 접근 권한을 설정했다.

```bash
chmod 600 .env
```

운영 환경의 비밀값은 GitHub 저장소에 게시하지 않는다.

## 7. Production Docker Compose

운영용 Docker Compose에서는 로컬 소스코드를 직접 빌드하지 않고 GHCR에 게시된 이미지를 사용한다.

### Services

| Service | Responsibility |
|---|---|
| api | FastAPI 애플리케이션 |
| db | PostgreSQL 데이터베이스 |
| redis | 캐시 및 Rate Limiting |
| migrate | Alembic 마이그레이션 |

### Production Improvements

- Docker 이미지 Digest 기반 배포
- PostgreSQL 및 Redis 호스트 포트 미공개
- FastAPI localhost 바인딩
- 영구 데이터 저장을 위한 Docker Volume
- Healthcheck 기반 서비스 실행 순서 제어
- 장기 실행 서비스의 자동 재시작 정책
- API 및 Migration 컨테이너 Linux Capability 제거
- no-new-privileges 적용

### API Port Binding

```yaml
ports:
  - "127.0.0.1:8000:8000"
```

### Restart Policy

```yaml
restart: unless-stopped
```

Alembic Migration은 일회성 작업이므로 자동 재시작 정책을 적용하지 않았다.

## 8. GHCR 이미지 기반 배포

Day31에서 구축한 GitHub Container Registry를 활용하여 AWS 서버에 백엔드를 배포했다.

```bash
sudo docker compose pull

sudo docker compose up \
    -d \
    --no-build \
    --wait \
    --wait-timeout 180
```

이미지 태그 대신 불변 Digest를 사용하여 실행할 이미지 콘텐츠를 명확하게 지정했다.

```text
ghcr.io/jinh03/trip_planner@sha256:...
```

### Deployment Result

| Container | Status |
|---|---|
| api | Healthy |
| db | Healthy |
| redis | Healthy |
| migrate | Exited (0) |

## 9. Healthcheck 검증

### Liveness

```bash
curl -fsS http://127.0.0.1:8000/health/live
```

```json
{
  "status": "ok"
}
```

### Readiness

```bash
curl -fsS http://127.0.0.1:8000/health/ready
```

```json
{
  "status": "ok",
  "services": {
    "database": "up",
    "redis": "up"
  }
}
```

FastAPI 실행뿐만 아니라 PostgreSQL과 Redis 연결 상태까지 검증했다.

## 10. SSH Port Forwarding

FastAPI 포트를 외부에 공개하지 않고 Windows 브라우저에서 AWS 서버의 Swagger UI에 접근하기 위해 SSH 터널링을 사용했다.

```powershell
ssh -i "$HOME\.ssh\tripcs-key.pem" -N -L 127.0.0.1:8001:127.0.0.1:8000 ubuntu@PUBLIC_IP
```

### Request Flow

```text
Windows Browser
    |
localhost:8001
    |
Encrypted SSH Tunnel
    |
AWS EC2 localhost:8000
    |
FastAPI
```

### Verification

- Swagger UI 접속 성공
- AWS API 원격 접근 성공
- 추가적인 API 인바운드 포트 개방 불필요

## 11. Bash Deployment Script

AWS 서버에 scripts/deploy.sh를 구현했다.

### Features

- Docker 이미지 주소 형식 검증
- 신규 이미지 다운로드
- 이전 이미지 존재 확인
- Docker Compose 설정 검증
- 신규 이미지 배포
- Readiness Healthcheck
- 성공 시 배포 이미지 Digest 저장
- 실패 시 이전 API 이미지 복구
- flock 기반 동시 배포 방지

### Deployment Flow

```text
Validate Image
    |
Acquire Deployment Lock
    |
Load Previous Image
    |
Pull New Image
    |
Validate Compose
    |
Deploy New Image
    |
Healthcheck
    |
Success -> Save New Digest
Failure -> Rollback
```

### Bash Error Handling

```bash
set -euo pipefail
```

처리되지 않은 명령 실패, 정의되지 않은 변수 사용 및 파이프라인 내부 오류를 감지하도록 구성했다.

### Deployment Lock

```bash
exec 9>.deploy.lock

if ! flock -n 9; then
    echo "Another deployment is running."
    exit 1
fi
```

동시에 여러 배포 스크립트가 실행되는 상황을 방지한다.

## 12. Rollback Strategy

신규 이미지 배포에 실패할 경우 이전 API 이미지로 복구하도록 구현했다.

### Rollback Process

1. 기존 이미지 Digest 확보
2. 신규 이미지 배포
3. Healthcheck 실패 감지
4. 이전 API 이미지 복구
5. Readiness 재검증
6. 기존 이미지 설정 유지
7. 배포 실패 종료 코드 반환

롤백이 성공하더라도 신규 배포 자체는 실패했으므로 종료 코드 1을 반환한다.

### Fault Injection Test

테스트용 배포 스크립트를 별도로 생성하고 의도적으로 배포 검증 실패를 발생시켰다.

동일 이미지 기반 장애 시뮬레이션으로 실패 감지 및 롤백 함수 실행을 검증했다.

서로 다른 이미지 버전 사이의 장애 복구와 DB 스키마 복구는 추가 검증이 필요하다.

## 13. Build Once CI Pipeline

기존 CI 파이프라인에서는 보안 검사 이미지와 GHCR 게시 이미지를 각각 빌드했다.

이 방식은 검사한 이미지와 실제 배포되는 이미지의 동일성을 보장하기 어렵다.

### Before

```text
Build Image A
    |
Trivy Scan

Build Image B
    |
Push to GHCR
```

### After

```text
Python Tests
    |
Build Image Once
    |
Trivy Security Gate
    |
Tag Scanned Image
    |
Push Same Image to GHCR
```

Security와 Publish 작업을 동일 Job으로 통합하여 검사한 로컬 이미지를 재빌드하지 않고 게시하도록 개선했다.

### Image Tags

| Tag | Purpose |
|---|---|
| latest | 최신 게시 이미지 |
| sha-commit | Git 커밋별 이미지 추적 |
| deploy | 자동 배포 대상 |
| sha256 Digest | 불변 이미지 콘텐츠 식별 |

GitHub Actions concurrency 설정을 적용하여 동일 브랜치에서 게시 작업이 중복 실행되는 상황을 제한했다.

## 14. Container Security Incident

CI 개선 과정에서 Trivy Security Gate가 새로운 Debian OS 취약점을 발견했다.

### Vulnerability

| Item | Value |
|---|---|
| CVE | CVE-2026-124851 |
| Package | libzstd1 |
| Severity | HIGH |
| Installed Version | 1.5.7+dfsg-1 |
| Fixed Version | 1.5.7+dfsg-1+deb13u1 |

### Incident Flow

```text
Git Push
    |
Python Tests PASSED
    |
Docker Build PASSED
    |
Trivy Security Gate FAILED
    |
GHCR Publication Blocked
```

보안 검사 실패로 deploy 태그가 게시되지 않았으며 EC2에서도 신규 배포 이미지 다운로드가 실패했다.

### Solution

기존 Dockerfile에 libzstd1 패키지 업데이트를 추가했다.

```dockerfile
RUN apt-get update \
    && apt-get install -y --no-install-recommends --only-upgrade \
        zlib1g \
        libzstd1 \
    && rm -rf /var/lib/apt/lists/*
```

### Result

- libzstd1 보안 패치 적용
- Python 테스트 통과
- Trivy Security Gate 통과
- GHCR 이미지 게시 성공
- AWS 신규 이미지 배포 성공

취약점을 무시하거나 보안 검사 기준을 완화하지 않고 실제 패키지를 업데이트하여 해결했다.

현재 Security Gate는 HIGH 및 CRITICAL 등급 중 수정 가능한 취약점을 차단하도록 설정되어 있다.

보안 검사 통과가 모든 취약점의 부재를 의미하지는 않는다.

## 15. Pull-Based Continuous Deployment

GitHub Actions Runner에서 EC2로 직접 SSH 접속하는 대신 서버가 GHCR의 배포 후보 이미지를 주기적으로 확인하는 Pull 기반 배포 방식을 선택했다.

### Advantages

- GitHub에 AWS SSH 개인키 등록 불필요
- GitHub Actions Runner의 외부 SSH 접근 불필요
- 기존 SSH 접근 제한 유지
- 서버에서 배포 실행 제어 가능
- 이미지 Digest 기반 버전 관리

### Auto Deployment Script

scripts/auto-deploy.sh

### Features

- GHCR deploy 태그 다운로드
- 신규 이미지 Digest 확인
- 현재 배포 이미지와 비교
- 동일 이미지 배포 생략
- 신규 이미지 자동 배포
- 실패한 이미지 Digest 기록
- 동일 실패 이미지 반복 배포 방지
- 자동 배포 검사 중복 실행 방지

### Failed Image Tracking

```text
.failed-image
```

배포에 실패한 이미지 Digest를 저장하여 같은 실패 이미지의 반복적인 자동 배포를 방지한다.

## 16. systemd Service

자동 배포 스크립트를 systemd 사용자 서비스로 등록했다.

### File

```text
~/.config/systemd/user/tripcs-deploy.service
```

### Configuration

```ini
[Unit]
Description=TripCS Automatic Docker Deployment

[Service]
Type=oneshot
WorkingDirectory=/home/ubuntu/tripcs
ExecStart=/bin/bash /home/ubuntu/tripcs/scripts/auto-deploy.sh
TimeoutStartSec=900
UMask=0077
```

### Troubleshooting

최초 서비스 실행 시 다음 오류가 발생했다.

```text
Exec format error
status=203/EXEC
```

스크립트 파일 형식을 정리하고 ExecStart에서 Bash 인터프리터를 명시하여 해결했다.

### Verification

```text
Already up to date.
Finished tripcs-deploy.service.
```

## 17. systemd Timer

### File

```text
~/.config/systemd/user/tripcs-deploy.timer
```

### Configuration

```ini
[Unit]
Description=Check TripCS deployment every 60 seconds

[Timer]
OnBootSec=60s
OnUnitInactiveSec=60s
AccuracySec=1s
Unit=tripcs-deploy.service

[Install]
WantedBy=timers.target
```

자동 배포 서비스가 종료된 후 약 60초 뒤 다시 실행하도록 구성했다.

### Enable Linger

```bash
sudo loginctl enable-linger ubuntu
```

SSH 세션 종료 후에도 사용자 systemd 서비스가 유지되도록 설정했다.

### Activation

```bash
systemctl --user daemon-reload

systemctl --user enable --now tripcs-deploy.timer
```

### Monitoring

```bash
systemctl --user list-timers --all --no-pager

journalctl --user -u tripcs-deploy.service -f
```

## 18. End-to-End CI/CD Architecture

```text
Developer
    |
Git Push
    |
GitHub Actions
    |
    +-- Python Tests
    +-- Docker Build Once
    +-- Trivy Security Gate
    +-- GHCR Image Publication
    |
GitHub Container Registry
    |
    | Pull-Based Deployment
    |
AWS EC2
    |
systemd Timer
    |
systemd Service
    |
auto-deploy.sh
    |
Digest Comparison
    |
deploy.sh
    |
Docker Compose
    |
    +-- Alembic Migration
    +-- FastAPI
    +-- PostgreSQL
    +-- Redis
    |
Healthcheck
    |
Success / Rollback
```

## 19. End-to-End Deployment Verification

빈 Git 커밋을 생성하여 애플리케이션 기능 변경 없이 CI/CD 파이프라인을 검증했다.

```bash
git commit --allow-empty \
    -m "test: verify end-to-end automatic deployment"

git push origin main
```

EC2 서버에서 신규 이미지가 자동으로 감지되고 배포되는 것을 확인했다.

### Previous Image

```text
sha256:0750a4e678c390653e89e0b4d513957ee2f8abcdba3edb6415fd9691ae53c139
```

### New Image

```text
sha256:6ef18f16997c704db03e0781d1f6a27cca7a8ab0b6f8cec79ef5323f69365ce8
```

### Deployed Revision

```text
25832ff6c0794579b1ade8297c4c3b4fb104747e
```

### Final Container Status

| Service | Result |
|---|---|
| FastAPI | Healthy |
| PostgreSQL | Healthy |
| Redis | Healthy |
| Migration | Exited (0) |
| Readiness | OK |
| Deployment Digest | Updated |
| Automatic Image Detection | PASSED |
| Automatic Deployment | Verified |

API와 Migration 컨테이너가 신규 이미지로 교체되었으며 기존 PostgreSQL 및 Redis 컨테이너는 유지되었다.

## 20. Project Structure

### Local Repository

```text
trip_planner/
├── backend/
├── alembic/
├── tests/
├── scripts/
├── .github/
│   └── workflows/
│       ├── test.yml
│       ├── security.yml
│       └── publish.yml
├── Dockerfile
├── compose.yaml
├── compose.ghcr.yaml
├── requirements.txt
└── README_Day32.md
```

### AWS Server

```text
/home/ubuntu/tripcs/
├── .env
├── compose.yaml
└── scripts/
    ├── deploy.sh
    └── auto-deploy.sh
```

### systemd Configuration

```text
~/.config/systemd/user/
├── tripcs-deploy.service
└── tripcs-deploy.timer
```

## 21. AWS Cost Management

AWS 무료 플랜 및 크레딧 상태를 확인했다.

2026년 11월 28일 콘솔 표시 기준:

- Remaining Credit: $100
- Remaining Period: 181 days
- Expiration Date: May 28, 2027
- Total EC2 Instances: 1
- Running EC2 Instances: 0
- EBS Volumes: 1
- Elastic IP Addresses: 0

실습하지 않는 동안 EC2를 중지하여 불필요한 컴퓨팅 비용을 줄이는 전략을 적용한다.

EC2 중지 이후에도 EBS 스토리지 비용이 발생할 수 있으며 재시작 시 퍼블릭 IPv4 주소가 변경될 수 있다.

AWS Budgets 비용 알림 설정은 추가 작업으로 남겨 두었다.

## 22. Limitations & Future Improvements

현재 구현은 단일 EC2 서버를 기반으로 한 학습 및 포트폴리오용 배포 환경이다.

향후 개선 사항:

- Nginx Reverse Proxy
- 도메인 연결
- HTTPS 및 TLS 인증서
- 운영 환경 CORS 설정
- 외부 API 및 OAuth 운영 환경 설정
- PostgreSQL 백업 및 복구
- Backward-Compatible Database Migration
- 실제 서로 다른 이미지 버전 간 롤백 테스트
- 무중단 배포
- 컨테이너 이미지 서명 검증
- 배포 실패 알림
- 자동 배포 스크립트의 권한 및 오류 처리 강화
- PostgreSQL 및 Redis 이미지 보안 검사
- AWS Budgets 비용 알림
- 서버 중지 및 재시작 이후 자동 복구 검증
- 서버 배포 설정의 Git 버전 관리

## 23. What I Learned

Day32에서는 단순히 애플리케이션을 개발하는 것에서 나아가 실제 클라우드 서버에 배포하고 운영하는 과정을 경험했다.

특히 CI에서 발생한 새로운 OS 취약점을 분석하고 보안 패치를 적용하면서 DevSecOps 파이프라인의 중요성을 이해했다.

또한 Docker 이미지 Digest, Healthcheck, Rollback, systemd Timer를 활용하여 재현 가능하고 자동화된 배포 환경을 구축했다.

# Day33 — Nginx Reverse Proxy, DNS & DDNS Automation

## 1. 학습 목표

- AWS EC2 재시작 이후 서비스 자동 복구 검증
- Nginx 설치 및 서비스 구성
- Reverse Proxy 아키텍처 구축
- AWS Security Group HTTP 접근 제어
- Proxy Header 설정
- Uvicorn Trusted Proxy 설정
- 실제 클라이언트 IP 인식 문제 해결
- IP Spoofing 방지 테스트
- DuckDNS 무료 도메인 연결
- DNS 및 DDNS 개념 이해
- Bash 기반 DDNS 자동 갱신 스크립트 구현
- systemd 기반 DDNS 자동화
- Nginx Virtual Host 및 Host Filtering 구현
- HTTPS 적용을 위한 인프라 준비

## 2. 기술 스택

| Technology | Purpose |
|---|---|
| AWS EC2 | 클라우드 인프라 |
| Ubuntu 26.04.1 LTS | 서버 운영체제 |
| Nginx 1.28.3 | Reverse Proxy |
| FastAPI | REST API 서버 |
| Uvicorn | ASGI 서버 |
| PostgreSQL | 관계형 데이터베이스 |
| Redis | 캐싱 및 Rate Limiting |
| Docker Compose | 컨테이너 관리 |
| DuckDNS | 무료 Dynamic DNS |
| Bash | 서버 자동화 스크립트 |
| systemd | 서비스 및 타이머 관리 |
| GitHub Actions | CI 파이프라인 |
| GHCR | 컨테이너 이미지 저장소 |

## 3. AWS EC2 자동 복구 검증

Day32 실습 종료 이후 중지했던 EC2 인스턴스를 다시 시작했다.

EC2 재시작 이후 변경된 퍼블릭 IPv4 주소를 확인하고 SSH를 통해 접속했다.

### SSH Connection

```powershell
$serverIp = Read-Host "EC2 퍼블릭 IPv4 주소 입력"

ssh -i "$HOME\.ssh\tripcs-key.pem" "ubuntu@$serverIp"
```

### Application Healthcheck

```bash
curl -fsS http://127.0.0.1:8000/health/live

curl -fsS http://127.0.0.1:8000/health/ready
```

### Result

```json
{
  "status": "ok",
  "services": {
    "database": "up",
    "redis": "up"
  }
}
```

Docker 컨테이너의 자동 재시작 정책과 systemd 사용자 서비스 설정을 통해 EC2 재시작 이후에도 백엔드 및 자동 배포 타이머가 정상적으로 복구되는 것을 확인했다.

## 4. Nginx 설치

Ubuntu 호스트에 Nginx를 직접 설치했다.

```bash
sudo apt update

sudo apt install -y nginx
```

### Enable Nginx

```bash
sudo systemctl enable --now nginx
```

### Verification

```bash
nginx -v

sudo systemctl is-active nginx

curl -I http://127.0.0.1
```

### Result

```text
nginx version: nginx/1.28.3 (Ubuntu)
active
HTTP/1.1 200 OK
```

서버 재시작 이후에도 Nginx가 자동 실행되도록 설정했다.

## 5. Reverse Proxy Architecture

기존 Day32에서는 SSH Port Forwarding을 통해서만 FastAPI에 접근했다.

Day33에서는 Nginx를 외부 요청의 진입점으로 구성했다.

### Before

```text
Developer
    |
SSH Tunnel :22
    |
FastAPI :8000
    |
PostgreSQL / Redis
```

### After

```text
Client
    |
HTTP :80
    |
AWS Security Group
    |
Nginx Reverse Proxy
    |
FastAPI :8000
    |
PostgreSQL / Redis
```

FastAPI의 호스트 포트는 기존과 동일하게 localhost에 바인딩하여 인터넷에 직접 공개하지 않는다.

```yaml
ports:
  - "127.0.0.1:8000:8000"
```

### Advantages

- 백엔드 서버 직접 노출 방지
- 외부 요청 진입점 관리
- 도메인 기반 요청 처리
- Proxy Header 설정
- 접근 로그 및 오류 로그 관리
- HTTPS 적용 기반 확보

## 6. Nginx Configuration Management

Ubuntu의 Nginx 설정 관리 구조를 활용했다.

```text
/etc/nginx/
├── nginx.conf
├── sites-available/
│   ├── default
│   └── tripcs.conf
└── sites-enabled/
    └── tripcs.conf
```

sites-available에는 설정 파일을 보관하고, sites-enabled에는 활성화할 설정 파일의 심볼릭 링크를 생성했다.

```bash
sudo ln -s \
    /etc/nginx/sites-available/tripcs.conf \
    /etc/nginx/sites-enabled/tripcs.conf
```

기존 기본 사이트 설정은 비활성화했다.

```bash
sudo unlink /etc/nginx/sites-enabled/default
```

원본 기본 설정 파일은 유지했다.

## 7. Production Nginx Configuration

최종적으로 TripCS 도메인 전용 가상 서버와 기본 요청 차단 서버를 구성했다.

File:

/etc/nginx/sites-available/tripcs.conf

```nginx
server {
    listen 80 default_server;

    server_name _;
    server_tokens off;

    return 444;
}

server {
    listen 80;

    server_name tripcs.duckdns.org;

    server_tokens off;

    client_max_body_size 10M;

    access_log /var/log/nginx/tripcs-access.log;
    error_log /var/log/nginx/tripcs-error.log;

    location / {
        proxy_pass http://127.0.0.1:8000;

        proxy_http_version 1.1;

        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;

        proxy_connect_timeout 5s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
}
```

## 8. Nginx Configuration Details

### Reverse Proxy

```nginx
location / {
    proxy_pass http://127.0.0.1:8000;
}
```

Nginx로 전달된 HTTP 요청을 내부 FastAPI 서버로 전달한다.

### Proxy Headers

| Header | Responsibility |
|---|---|
| Host | 요청 대상 호스트 정보 |
| X-Real-IP | 직접 연결된 클라이언트 IP |
| X-Forwarded-For | 백엔드에 전달할 클라이언트 IP |
| X-Forwarded-Proto | 원래 요청의 프로토콜 |

### Security and Timeout

| Configuration | Purpose |
|---|---|
| server_tokens off | Nginx 버전 정보 노출 제한 |
| client_max_body_size 10M | 요청 본문 크기 제한 |
| proxy_connect_timeout 5s | 백엔드 연결 시간 제한 |
| proxy_send_timeout 60s | 백엔드 요청 전송 타임아웃 |
| proxy_read_timeout 60s | 백엔드 응답 읽기 타임아웃 |

요청 크기와 타임아웃은 학습용 초기 운영 기준으로 설정했다.

proxy_read_timeout과 proxy_send_timeout은 전체 요청 처리 시간의 절대적인 상한이 아니라 연속된 읽기 또는 쓰기 작업 사이의 시간 제한이다.

## 9. Configuration Validation and Reload

Nginx 설정을 변경한 이후 문법 검사를 수행했다.

```bash
sudo nginx -t
```

검사에 성공한 경우에만 새로운 설정을 반영했다.

```bash
sudo nginx -t && sudo systemctl reload nginx
```

### Result

```text
nginx: the configuration file /etc/nginx/nginx.conf syntax is ok

nginx: configuration file /etc/nginx/nginx.conf test is successful
```

서비스 전체를 재시작하는 대신 reload를 사용하여 기존 연결에 대한 영향을 최소화하면서 설정을 반영했다.

## 10. AWS Security Group

HTTPS 적용 전까지 HTTP 접근을 개인 IP로 제한했다.

### Inbound Rules

| Type | Port | Source |
|---|---|---|
| SSH | 22 | My IP |
| HTTP | 80 | My IP |

FastAPI, PostgreSQL, Redis 포트는 외부에 직접 공개하지 않았다.

| Service | Port | Public Access |
|---|---|---|
| FastAPI | 8000 | Blocked |
| PostgreSQL | 5432 | Blocked |
| Redis | 6379 | Blocked |
| HTTPS | 443 | Not configured yet |

현재 HTTP 접근은 개발 및 검증 목적으로만 허용하며 로그인 정보, JWT 및 개인정보를 HTTP로 전송하지 않는다.

## 11. External API Verification

Windows PowerShell에서 EC2의 Nginx에 직접 HTTP 요청을 전송했다.

```powershell
Test-NetConnection -ComputerName $serverIp -Port 80

curl.exe "http://$serverIp/health/live"

curl.exe "http://$serverIp/health/ready"
```

브라우저를 통해 Swagger UI에도 접근했다.

```powershell
Start-Process "http://$serverIp/docs"
```

### Result

- HTTP 접근 성공
- FastAPI Liveness 응답 성공
- PostgreSQL 및 Redis Readiness 응답 성공
- Swagger UI 접근 성공
- SSH 터널링 없이 원격 API 접근 성공

이후 도메인 전용 Nginx 설정으로 변경하면서 일반적인 IP 주소 직접 접근은 기본 서버에서 차단하도록 개선했다.

## 12. Incident — Incorrect Client IP

Nginx Reverse Proxy 연결 이후 FastAPI에서 실제 사용자 IP 대신 Docker Gateway IP를 인식하는 문제가 발생했다.

### Application Log

```text
INFO: 172.18.0.1:53044 - "GET /docs HTTP/1.1" 200 OK

INFO: 172.18.0.1:53054 - "GET /openapi.json HTTP/1.1" 200 OK
```

Docker Gateway를 확인했다.

```bash
sudo docker inspect tripcs-api-1 \
    --format '{{range .NetworkSettings.Networks}}{{.Gateway}}{{end}}'
```

### Result

```text
172.18.0.1
```

### Root Cause

Nginx가 Proxy Header를 전달하더라도 Uvicorn에서 Docker Gateway를 신뢰할 프록시로 설정하지 않으면 실제 연결 상대의 IP를 클라이언트 IP로 사용한다.

### Potential Impact

- 서로 다른 사용자를 동일 IP로 인식
- IP 기반 Rate Limiting 정확도 저하
- 클라이언트 접근 로그 정확도 저하
- 보안 사고 분석의 어려움

## 13. Uvicorn Trusted Proxy Configuration

운영 서버의 .env 파일에 신뢰할 프록시 IP를 추가했다.

```dotenv
FORWARDED_ALLOW_IPS=127.0.0.1,172.18.0.1
```

모든 IP를 신뢰하는 wildcard 설정은 사용하지 않았다.

### Pause Automatic Deployment

환경변수 변경 과정에서 자동 배포와 충돌하지 않도록 타이머를 일시 중지했다.

```bash
systemctl --user stop tripcs-deploy.timer

systemctl --user is-active tripcs-deploy.service
```

배포 서비스가 inactive 상태인지 확인했다.

### Recreate API Container

환경변수 변경 사항을 반영하기 위해 API 컨테이너만 재생성했다.

```bash
sudo docker compose config --quiet

sudo docker compose up -d \
    --no-build \
    --no-deps \
    --force-recreate \
    --wait \
    --wait-timeout 180 \
    api
```

PostgreSQL, Redis, Migration 컨테이너는 재생성하지 않았다.

### Verification

```bash
sudo docker compose exec -T api \
    printenv FORWARDED_ALLOW_IPS
```

```text
127.0.0.1,172.18.0.1
```

API 컨테이너가 Healthy 상태로 복구되었으며 Readiness 검사에도 성공했다.

### Resume Automatic Deployment

```bash
systemctl --user start tripcs-deploy.timer
```

## 14. IP Spoofing Prevention

외부 클라이언트가 임의의 X-Forwarded-For 헤더를 전달하더라도 해당 값을 그대로 신뢰하지 않도록 설정했다.

```nginx
proxy_set_header X-Forwarded-For $remote_addr;
```

현재 아키텍처에서 Nginx는 외부 요청을 직접 받는 첫 번째 Reverse Proxy이므로 수신된 X-Forwarded-For 값을 실제 연결 IP로 덮어쓴다.

### Normal Request

```powershell
$domain = "tripcs.duckdns.org"

curl.exe "http://$domain/health/live?test=real-ip"
```

### Spoofed Request

```powershell
curl.exe -H "X-Forwarded-For: 1.2.3.4" `
    "http://$domain/health/live?test=spoofed-ip"
```

### Application Log Verification

```bash
sudo docker compose logs --tail=100 api | grep 'test='
```

### Result

개인 IP를 마스킹하여 기록했다.

```text
INFO: CLIENT_IP:0 - "GET /health/live?test=real-ip HTTP/1.1" 200 OK

INFO: CLIENT_IP:0 - "GET /health/live?test=spoofed-ip HTTP/1.1" 200 OK
```

| Test | Result |
|---|---|
| 실제 클라이언트 IP 전달 | PASSED |
| 위조 IP 헤더 무시 | PASSED |
| 정상 요청 응답 | HTTP 200 |
| 위조 헤더 요청 응답 | HTTP 200 |

두 요청에서 동일한 실제 클라이언트 IP를 인식했으며 위조된 IP는 반영되지 않았다.

현재 Nginx를 통과하는 HTTP 요청 경로에서 IP 헤더 위조 방지를 검증했다.

IP 기반 Rate Limiting의 실제 제한 횟수 검증은 추가 작업으로 남겨 두었다.

## 15. DNS & DDNS

일반 DNS는 도메인 이름을 IP 주소 등의 DNS 레코드와 연결하는 시스템이다.

EC2의 자동 할당 퍼블릭 IPv4 주소는 인스턴스를 중지했다가 시작하면 변경될 수 있다.

이 문제를 해결하기 위해 Dynamic DNS 서비스를 적용했다.

### Selected Solution

DuckDNS

### Domain

```text
tripcs.duckdns.org
```

별도의 유료 도메인 구매나 Elastic IP 할당 없이 도메인 기반 접근 구조를 구축했다.

## 16. Incident — DNS Resolution Failure

초기 Windows DNS 조회 과정에서 다음과 같이 불필요한 DNS 접미사가 추가되는 문제가 발생했다.

```text
tripcs.duckdns.org.skbroadband
```

조회된 IP 주소가 EC2의 퍼블릭 IPv4 주소와 일치하지 않았다.

### Troubleshooting

완전한 도메인 이름을 지정하고 외부 DNS Resolver를 이용한 조회 방법을 사용했다.

```powershell
ipconfig /flushdns

nslookup tripcs.duckdns.org. 8.8.8.8

nslookup tripcs.duckdns.org. 1.1.1.1
```

DuckDNS 관리 페이지에서 EC2의 퍼블릭 IPv4 등록 상태도 확인했다.

최종적으로 도메인을 통한 FastAPI Swagger UI 접근에 성공했다.

초기 문제는 DNS 레코드 등록 및 조회 상태를 확인하여 해결했으며, 개별 DNS 캐시와 접미사 동작이 실패에 미친 정확한 영향은 별도로 확정하지 않았다.

## 17. DuckDNS Credential Management

DuckDNS 인증 정보를 애플리케이션 환경변수와 분리했다.

File:

/home/ubuntu/tripcs/.duckdns.env

```dotenv
DUCKDNS_DOMAIN=tripcs
DUCKDNS_TOKEN=YOUR_SECRET_TOKEN
```

### File Permission

```bash
chmod 600 .duckdns.env

ls -l .duckdns.env
```

### Result

```text
-rw------- 1 ubuntu ubuntu ... .duckdns.env
```

DuckDNS 인증 파일을 소유자만 읽고 수정할 수 있도록 제한했다.

토큰을 애플리케이션 컨테이너에 전달할 필요가 없으므로 기존 .env 파일과 분리했다.

토큰이 외부에 노출될 경우 DNS 레코드가 변경될 수 있으므로 재발급 및 기존 토큰 폐기 절차가 필요하다.

실습 중 스크린샷에 노출된 토큰의 재발급 여부는 최종 확인이 필요하다.

### Recommended Git Ignore Rules

```gitignore
# DuckDNS credentials
.duckdns.env

# Environment backups
.env.*.bak
```

실제 비밀값 파일은 GitHub에 게시하지 않는다.

## 18. DDNS Update Script

EC2의 퍼블릭 IPv4 주소가 변경되더라도 DuckDNS 레코드를 자동 갱신하도록 Bash 스크립트를 작성했다.

File:

scripts/update-ddns.sh

```bash
#!/usr/bin/env bash

set -euo pipefail
umask 077

cd /home/ubuntu/tripcs

source .duckdns.env

: "${DUCKDNS_DOMAIN:?Domain required}"
: "${DUCKDNS_TOKEN:?Token required}"

echo "[DDNS] Updating ${DUCKDNS_DOMAIN}.duckdns.org..."

if ! RESULT=$(curl -4 -fsS \
    --connect-timeout 10 \
    --max-time 30 \
    --config - <<CURL_CONFIG
url = "https://www.duckdns.org/update?domains=${DUCKDNS_DOMAIN}&token=${DUCKDNS_TOKEN}&ip="
CURL_CONFIG
); then
    echo "[DDNS] Request FAILED"
    exit 1
fi

if [[ "$RESULT" == "OK" ]]; then
    echo "[DDNS] Update PASSED"
else
    echo "[DDNS] Update FAILED"
    exit 1
fi
```

### Features

- 별도 인증 파일 사용
- 필수 환경변수 검증
- IPv4 기반 API 요청
- 퍼블릭 IP 자동 감지
- 연결 및 요청 시간 제한
- 네트워크 요청 실패 처리
- DuckDNS API 응답 검증
- 실패 시 종료 코드 1 반환
- 일반 로그에 인증 토큰 출력 방지
- curl 표준 입력을 통한 토큰 전달

### Manual Execution

```bash
chmod 700 scripts/update-ddns.sh

./scripts/update-ddns.sh
```

### Result

```text
[DDNS] Updating tripcs.duckdns.org...
[DDNS] Update PASSED
```

## 19. systemd DDNS Service

DDNS 갱신 스크립트를 systemd 사용자 서비스로 등록했다.

File:

~/.config/systemd/user/tripcs-ddns.service

```ini
[Unit]
Description=TripCS DuckDNS IP Update

[Service]
Type=oneshot
WorkingDirectory=/home/ubuntu/tripcs
ExecStart=/bin/bash /home/ubuntu/tripcs/scripts/update-ddns.sh
TimeoutStartSec=60
UMask=0077
```

### Responsibilities

- DDNS 스크립트 실행
- 일회성 작업 관리
- 실행 시간 제한
- 성공 및 실패 상태 관리
- journalctl 로그 관리

## 20. systemd DDNS Timer

File:

~/.config/systemd/user/tripcs-ddns.timer

```ini
[Unit]
Description=Update TripCS DuckDNS every 5 minutes

[Timer]
OnBootSec=30s
OnUnitInactiveSec=5min
AccuracySec=1s
Unit=tripcs-ddns.service

[Install]
WantedBy=timers.target
```

### Timer Configuration

| Option | Purpose |
|---|---|
| OnBootSec=30s | 시스템 부팅 이후 최초 실행 기준 |
| OnUnitInactiveSec=5min | 이전 서비스 종료 후 5분 뒤 실행 |
| AccuracySec=1s | 타이머 실행 정밀도 |
| Unit | 실행할 DDNS 서비스 지정 |

### Activation

```bash
systemctl --user daemon-reload

systemctl --user enable --now tripcs-ddns.timer

systemctl --user start tripcs-ddns.service
```

### Monitoring

```bash
systemctl --user list-timers --all --no-pager

journalctl --user -u tripcs-ddns.service -n 20 --no-pager
```

### Result

```text
Starting tripcs-ddns.service

[DDNS] Updating tripcs.duckdns.org...

[DDNS] Update PASSED

Finished tripcs-ddns.service
```

Day32에서 구성한 systemd Linger 설정을 활용하여 SSH 연결 종료와 독립적인 사용자 서비스 운영 기반을 확보했다.

## 21. Dual Automation Architecture

EC2에서 두 개의 독립적인 자동화 시스템을 운영하도록 구성했다.

| Timer | Interval | Responsibility |
|---|---|---|
| tripcs-deploy.timer | 60 seconds | GHCR 신규 이미지 자동 배포 |
| tripcs-ddns.timer | 5 minutes | DuckDNS IP 자동 갱신 |

```text
AWS EC2
    |
systemd User Manager
    |
    +-- Deployment Timer
    |       |
    |       auto-deploy.sh
    |       |
    |       GHCR
    |
    +-- DDNS Timer
            |
            update-ddns.sh
            |
            DuckDNS API
```

자동 배포와 IP 갱신을 별도 서비스로 분리하여 각각 독립적으로 실행하도록 설계했다.

DDNS 서비스 최초 실행과 타이머 활성화는 검증했으며, 반복 실행 및 실제 IP 변경 이후 갱신 여부는 추가 검증이 필요하다.

## 22. Virtual Host & Host Filtering

Nginx가 모든 Host 요청을 FastAPI로 전달하지 않도록 도메인 전용 가상 서버를 구성했다.

```nginx
server {
    listen 80 default_server;

    server_name _;
    server_tokens off;

    return 444;
}
```

정상 도메인은 별도의 server 블록에서 처리한다.

```nginx
server_name tripcs.duckdns.org;
```

Nginx는 요청의 Host 정보와 server_name을 비교하여 적절한 가상 서버를 선택한다.

등록되지 않은 Host 요청은 기본 서버에서 연결을 종료한다.

Host Filtering은 사용자 인증이나 방화벽을 대체하지 않는다.

## 23. Host Filtering Verification

### Valid Host

```bash
curl -fsS \
    -H "Host: tripcs.duckdns.org" \
    http://127.0.0.1/health/ready
```

### Result

```json
{
  "status": "ok",
  "services": {
    "database": "up",
    "redis": "up"
  }
}
```

### Invalid Host

```bash
curl -v \
    -H "Host: invalid.example.com" \
    http://127.0.0.1/health/ready
```

### Result

```text
curl: (52) Empty reply from server
```

Nginx의 비표준 return 444 동작에 의해 HTTP 응답 없이 연결이 종료되었다.

정상 도메인 요청만 FastAPI로 전달되는 것을 검증했다.

## 24. Logging and Monitoring

### Nginx Access Log

```bash
sudo tail -n 20 /var/log/nginx/tripcs-access.log
```

### Nginx Error Log

```bash
sudo tail -n 20 /var/log/nginx/tripcs-error.log
```

### FastAPI Application Log

```bash
sudo docker compose logs --tail=100 api
```

### Deployment Log

```bash
journalctl --user -u tripcs-deploy.service -n 20 --no-pager
```

### DDNS Log

```bash
journalctl --user -u tripcs-ddns.service -n 20 --no-pager
```

Nginx, FastAPI, CI/CD, DDNS 로그를 구분하여 장애 발생 위치를 파악할 수 있도록 구성했다.

## 25. Final Architecture

```text
Client / Future Next.js Frontend
    |
tripcs.duckdns.org
    |
DuckDNS
    |
AWS EC2 Public IPv4
    |
AWS Security Group
    |
    +-- SSH :22 (My IP)
    +-- HTTP :80 (My IP)
    |
Nginx Reverse Proxy
    |
    +-- Virtual Host
    +-- Host Filtering
    +-- Proxy Headers
    +-- IP Spoofing Prevention
    +-- Access / Error Logs
    |
FastAPI / Uvicorn
127.0.0.1:8000 (Host Binding)
    |
    +-- PostgreSQL
    +-- Redis

Background Automation
    |
    +-- systemd Deployment Timer
    |       |
    |       GHCR Image Deployment
    |
    +-- systemd DDNS Timer
            |
            DuckDNS IP Update
```

## 26. Server Directory Structure

```text
/home/ubuntu/tripcs/
├── .env
├── .duckdns.env
├── compose.yaml
└── scripts/
    ├── deploy.sh
    ├── auto-deploy.sh
    └── update-ddns.sh

/etc/nginx/
├── sites-available/
│   ├── default
│   ├── tripcs.conf
│   └── tripcs.conf.day33.bak
└── sites-enabled/
    └── tripcs.conf

~/.config/systemd/user/
├── tripcs-deploy.service
├── tripcs-deploy.timer
├── tripcs-ddns.service
└── tripcs-ddns.timer
```

위 구조는 AWS 서버에서 구성한 주요 파일을 나타낸다.

서버 전용 설정 파일과 스크립트의 Git 버전 관리는 추가 작업으로 남겨 두었다.

## 27. Final Verification

| Test | Result |
|---|---|
| EC2 Restart Recovery | PASSED |
| FastAPI Liveness | PASSED |
| PostgreSQL Readiness | PASSED |
| Redis Readiness | PASSED |
| Deployment Timer Recovery | PASSED |
| Nginx Installation | PASSED |
| Reverse Proxy | PASSED |
| External HTTP Access | PASSED |
| DuckDNS Domain Access | PASSED |
| Uvicorn Trusted Proxy | PASSED |
| Real Client IP | PASSED |
| X-Forwarded-For Spoofing Test | PASSED |
| Valid Host Request | PASSED |
| Invalid Host Blocking | PASSED |
| DDNS Manual Update | PASSED |
| DDNS systemd Service | PASSED |
| DDNS Timer Activation | PASSED |
| Secret File Permission | PASSED |
| DDNS Repeated Execution | Pending |
| DDNS After EC2 IP Change | Pending |

## 28. Limitations & Future Improvements

- HTTPS 및 TLS 인증서 적용
- HTTP to HTTPS Redirect
- TLS 인증서 자동 갱신
- 운영 환경 CORS 설정
- 외부 OAuth 및 이메일 서비스 운영 설정
- Docker Gateway IP 변경 대응
- Reverse Proxy 환경에서 실제 Rate Limiting 검증
- DuckDNS 노출 토큰 재발급 확인
- DDNS 반복 실행 및 실제 IP 변경 테스트
- AWS Budgets 비용 알림
- 서버 설정 파일 및 자동화 스크립트 Git 버전 관리
- Nginx 로그 보관 정책 검증
- 단일 EC2 서버의 장애 대응 개선

현재 HTTP 접근은 개인 IP로 제한되어 있으며 전체 인터넷에 공개된 운영 서비스는 아니다.

# Day34 — HTTPS, TLS Certificate & CORS Security

## 1. 학습 목표

- EC2 재시작 이후 서비스 자동 복구 검증
- DDNS 실제 IP 변경 대응 검증
- HTTP와 HTTPS의 차이 이해
- TLS Termination 아키텍처 이해
- Certbot 설치 및 Let's Encrypt 인증서 발급
- ACME HTTP-01 Webroot 인증
- AWS Security Group 접근 제어
- Nginx HTTPS Reverse Proxy 구성
- HTTP to HTTPS Redirect
- TLS 인증서 자동 갱신 구성
- FastAPI CORSMiddleware 구현
- CORS Preflight 및 Origin 검증
- 환경변수 기반 CORS 정책 관리
- pytest 회귀 테스트
- GitHub CI/CD 배포 준비

## 2. 기술 스택

| Technology | Purpose |
|---|---|
| AWS EC2 | 클라우드 서버 |
| Ubuntu 26.04.1 LTS | 운영체제 |
| Nginx | Reverse Proxy 및 TLS Termination |
| Let's Encrypt | 무료 TLS 인증서 발급 |
| Certbot 5.10.0 | 인증서 발급 및 갱신 |
| ACME | 인증서 관리 자동화 프로토콜 |
| DuckDNS | Dynamic DNS |
| FastAPI | REST API |
| CORSMiddleware | Cross-Origin 접근 정책 |
| PostgreSQL | 데이터베이스 |
| Redis | 캐싱 및 Rate Limiting |
| pytest | 자동화 테스트 |
| Docker Compose | 컨테이너 관리 |
| GitHub Actions | CI |
| GHCR | 컨테이너 이미지 저장소 |
| systemd | 서버 운영 자동화 |

## 3. EC2 Restart Recovery

Day33 실습 종료 이후 EC2를 다시 시작했다.

퍼블릭 IPv4 주소가 변경되었지만 기존 백엔드 컨테이너와 자동화 서비스가 정상적으로 복구되었다.

### Verification

```bash
cd ~/tripcs

sudo docker compose ps -a

curl -fsS http://127.0.0.1:8000/health/ready
```

### Result

| Container | Status |
|---|---|
| api | Healthy |
| db | Healthy |
| redis | Healthy |
| migrate | Exited (0) |

```json
{
  "status": "ok",
  "services": {
    "database": "up",
    "redis": "up"
  }
}
```

## 4. DDNS Real IP Change Verification

Day33에서 구현한 DuckDNS 자동 갱신 기능을 실제 EC2 중지 및 시작 환경에서 검증했다.

| Date | Public IPv4 |
|---|---|
| 2026-11-30 | 3.106.54.5 |
| 2026-12-01 | 13.239.3.40 |

### DNS Verification

Windows PowerShell:

```powershell
nslookup tripcs.duckdns.org. 8.8.8.8
```

### Result

```text
Name: tripcs.duckdns.org
Address: 13.239.3.40
```

### DDNS Service Logs

```bash
journalctl --user -u tripcs-ddns.service -n 15 --no-pager
```

```text
Dec 01 13:25:17 [DDNS] Update PASSED
Dec 01 13:30:18 [DDNS] Update PASSED
```

EC2 부팅 이후 DDNS 서비스가 자동 실행되고 약 5분 간격으로 반복 실행되는 것을 확인했다.

새로운 퍼블릭 IPv4와 DNS 조회 결과가 일치하여 Day33의 DDNS 실제 IP 변경 대응 검증을 완료했다.

## 5. Incident — SSH Connection Timeout

EC2에 SSH 접속하는 과정에서 연결 타임아웃이 발생했다.

```text
ssh: connect to host 13.239.3.40 port 22:
Connection timed out
```

AWS Security Group의 SSH 인바운드 규칙을 확인하고 현재 접속 IP에 대한 TCP 22번 포트 접근을 허용했다.

수정 이후 SSH 접속에 성공했다.

SSH 포트를 전체 인터넷에 공개하지 않고 필요한 IP로 제한했다.

## 6. HTTP vs HTTPS

HTTP는 전송 데이터를 자체적으로 암호화하지 않는다.

HTTPS는 TLS를 활용하여 통신의 기밀성, 무결성 및 서버 인증을 제공한다.

| Feature | HTTP | HTTPS |
|---|---|---|
| Default Port | 80 | 443 |
| Encryption | No | Yes |
| Server Authentication | No | Yes |
| Integrity Protection | No | Yes |

JWT 서명은 토큰의 무결성 검증을 위한 기능이며 네트워크 통신 암호화를 대체하지 않는다.

따라서 인증 정보 및 JWT를 안전하게 전송하기 위해 HTTPS가 필요하다.

## 7. TLS Termination Architecture

Nginx에서 TLS 통신을 처리하고 내부 FastAPI 서버에는 HTTP로 요청을 전달하는 구조를 선택했다.

```text
Client
    |
HTTPS :443
    |
Nginx
    |
TLS Termination
    |
HTTP 127.0.0.1:8000
    |
FastAPI
    |
PostgreSQL / Redis
```

### Advantages

- 애플리케이션과 TLS 인증서 관리 분리
- 외부 HTTPS 요청의 진입점 통합
- 기존 FastAPI 컨테이너 구조 유지
- 인증서 갱신 및 Reverse Proxy 설정 중앙 관리

## 8. Certbot Installation

Snap 기반으로 Certbot을 설치했다.

```bash
sudo snap install --classic certbot

sudo ln -s /snap/bin/certbot /usr/local/bin/certbot
```

### Verification

```bash
certbot --version

which certbot
```

### Result

```text
certbot 5.10.0
/usr/local/bin/certbot
```

## 9. ACME HTTP-01 Challenge

Let's Encrypt는 인증서 발급 전에 도메인 제어 권한을 검증한다.

TripCS에서는 HTTP-01 Webroot 인증 방식을 선택했다.

| Method | Description |
|---|---|
| HTTP-01 | HTTP 경로의 인증 파일 검증 |
| DNS-01 | DNS TXT 레코드 검증 |

HTTP-01 방식에서는 인증 서버가 외부 HTTP 80번 포트를 통해 Challenge 파일에 접근할 수 있어야 한다.

## 10. ACME Webroot Configuration

```bash
sudo mkdir -p /var/www/certbot/.well-known/acme-challenge

sudo chmod 755 /var/www/certbot
```

Nginx에 ACME Challenge 전용 경로를 구성했다.

```nginx
location ^~ /.well-known/acme-challenge/ {
    root /var/www/certbot;
    default_type text/plain;
    try_files $uri =404;
}
```

인증서 발급 전 일반 HTTP API 접근은 차단했다.

```nginx
location / {
    return 403;
}
```

이를 통해 인증 경로를 외부에 제공하면서 일반 FastAPI 요청은 전달하지 않도록 구성했다.

## 11. ACME Internal Verification

```bash
echo "tripcs-acme-test" | sudo tee \
    /var/www/certbot/.well-known/acme-challenge/test
```

```bash
curl -fsS \
    -H "Host: tripcs.duckdns.org" \
    http://127.0.0.1/.well-known/acme-challenge/test
```

### Result

```text
tripcs-acme-test
```

일반 API 경로 차단도 검증했다.

```bash
curl -I \
    -H "Host: tripcs.duckdns.org" \
    http://127.0.0.1/health/ready
```

```text
HTTP/1.1 403 Forbidden
```

## 12. Incident — ACME Connection Timeout

최초 인증서 발급 요청이 실패했다.

```text
Type: connection

Detail:
Timeout during connect (likely firewall problem)
```

### Root Cause

AWS Security Group에서 HTTP 80번 포트의 접근 범위가 개인 IP로 제한되어 있었다.

Let's Encrypt 인증 서버가 EC2의 ACME Challenge 경로에 접근할 수 없었다.

### Solution

HTTP 80번 포트의 접근 범위를 전체 IPv4로 변경했다.

### Security Group Policy

| Type | Port | Source |
|---|---|---|
| SSH | 22 | My IP |
| HTTP | 80 | 0.0.0.0/0 |
| HTTPS | 443 | My IP |

HTTP 규칙 변경 이후 인증서 발급에 성공했다.

HTTPS 규칙의 최종 적용 및 외부 접근 여부는 추가 확인이 필요하다.

FastAPI, PostgreSQL, Redis 포트는 외부에 직접 공개하지 않는 기존 정책을 유지한다.

## 13. TLS Certificate Issuance

```bash
sudo certbot certonly \
    --webroot \
    -w /var/www/certbot \
    -d tripcs.duckdns.org
```

### Result

```text
Successfully received certificate.
```

| Property | Value |
|---|---|
| Domain | tripcs.duckdns.org |
| Issuer | Let's Encrypt |
| Issue Date | 2026-12-01 |
| Expiration Date | 2027-03-01 |
| Validation | HTTP-01 |
| Authenticator | Webroot |

Certbot에서 자동 갱신 작업이 설정되었다는 메시지도 확인했다.

## 14. Certificate Files

```text
/etc/letsencrypt/live/tripcs.duckdns.org/
├── cert.pem
├── chain.pem
├── fullchain.pem
└── privkey.pem
```

| File | Responsibility |
|---|---|
| cert.pem | 서버 인증서 |
| chain.pem | 중간 인증서 체인 |
| fullchain.pem | 서버 인증서 및 중간 인증서 체인 |
| privkey.pem | TLS 개인키 |

개인키는 외부에 공개하거나 GitHub에 업로드하지 않는다.

## 15. Nginx HTTPS Configuration

다음은 Day34에서 설계한 최종 Nginx 설정이다.

실제 서버 반영 여부와 외부 HTTPS 응답은 최종 통합 테스트에서 확인한다.

```nginx
server {
    listen 80 default_server;

    server_name _;
    server_tokens off;

    return 444;
}

server {
    listen 80;

    server_name tripcs.duckdns.org;
    server_tokens off;

    location ^~ /.well-known/acme-challenge/ {
        root /var/www/certbot;
        default_type text/plain;
        try_files $uri =404;
    }

    location / {
        return 308 https://tripcs.duckdns.org$request_uri;
    }
}

server {
    listen 443 ssl default_server;

    server_name _;
    server_tokens off;

    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_reject_handshake on;

    return 444;
}

server {
    listen 443 ssl;

    server_name tripcs.duckdns.org;
    server_tokens off;

    ssl_certificate /etc/letsencrypt/live/tripcs.duckdns.org/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/tripcs.duckdns.org/privkey.pem;

    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_session_cache shared:TRIPCS_SSL:10m;
    ssl_session_timeout 1d;
    ssl_session_tickets off;

    client_max_body_size 10M;

    access_log /var/log/nginx/tripcs-access.log;
    error_log /var/log/nginx/tripcs-error.log;

    location / {
        proxy_pass http://127.0.0.1:8000;

        proxy_http_version 1.1;

        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;

        proxy_connect_timeout 5s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
}
```

### Security Configuration

- TLS 1.2 및 TLS 1.3 허용
- 등록되지 않은 TLS 서버 이름의 핸드셰이크 거부
- HTTP Host Filtering
- HTTP to HTTPS Redirect
- Day33의 IP 헤더 위조 방지 설정 유지
- FastAPI 내부 포트 바인딩 유지

## 16. HTTP to HTTPS Redirect

```nginx
return 308 https://tripcs.duckdns.org$request_uri;
```

308 Permanent Redirect는 HTTP Method와 요청 본문을 유지하는 영구 리다이렉트이다.

| Status Code | Type | Method Preservation Guarantee |
|---|---|---|
| 301 | Permanent | No |
| 302 | Temporary | No |
| 307 | Temporary | Yes |
| 308 | Permanent | Yes |

ACME Challenge 경로는 인증서 갱신을 위해 HTTP 접근을 유지한다.

리다이렉트는 최초 HTTP 요청을 암호화하지 않으므로 프론트엔드에서 처음부터 HTTPS API 주소를 사용해야 한다.

## 17. Certificate Renewal Automation

Certbot이 등록한 자동 갱신 작업을 활용한다.

```bash
sudo systemctl list-timers --all --no-pager | grep -i certbot
```

인증서 갱신 이후 Nginx가 새로운 인증서를 로드하도록 Deploy Hook을 설계했다.

File:

/etc/letsencrypt/renewal-hooks/deploy/10-reload-nginx.sh

```bash
#!/usr/bin/env bash

set -euo pipefail

echo "[TLS] Certificate renewed. Reloading Nginx..."

/usr/sbin/nginx -t
/usr/bin/systemctl reload nginx

echo "[TLS] Nginx reload PASSED"
```

### Renewal Simulation

```bash
sudo certbot renew --dry-run --run-deploy-hooks
```

모의 갱신을 통해 기존 운영 인증서를 교체하지 않고 인증 검증 과정과 Reload Hook을 테스트할 수 있다.

타이머 상태, Deploy Hook 실제 설치 여부 및 모의 갱신 결과는 최종 확인이 필요하다.

## 18. CORS — Cross-Origin Resource Sharing

CORS는 브라우저에서 다른 Origin의 리소스에 접근할 때 적용되는 정책이다.

Origin은 다음 세 가지 요소로 구성된다.

```text
Scheme + Host + Port
```

### Example

```text
Frontend:
http://localhost:3000

Backend:
https://tripcs.duckdns.org
```

프론트엔드와 백엔드의 Origin이 다르므로 브라우저 기반 API 통신을 위해 적절한 CORS 설정이 필요하다.

CORS는 사용자 인증이나 서버 방화벽을 대체하지 않는다.

## 19. CORS Policy

| Configuration | Value |
|---|---|
| Allowed Origins | localhost:3000, 127.0.0.1:3000 |
| Allowed Methods | GET, POST, PUT, PATCH, DELETE, OPTIONS |
| Allowed Headers | Authorization, Content-Type, X-Request-ID |
| Exposed Headers | X-Request-ID |
| Allow Credentials | False |
| Preflight Max Age | 600 seconds |
| Wildcard Origin | Rejected |

현재 JWT Bearer Token 인증 구조를 기준으로 정책을 설계했다.

향후 프론트엔드 배포 주소가 확정되면 환경변수에 해당 Origin을 추가한다.

## 20. CORS Configuration Module

File:

backend/cors.py

```python
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware


def get_allowed_origins() -> list[str]:
    raw_origins = os.getenv(
        "CORS_ALLOWED_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000",
    )

    origins = [
        origin.strip()
        for origin in raw_origins.split(",")
        if origin.strip()
    ]

    if "*" in origins:
        raise ValueError(
            "Wildcard CORS origins are not allowed"
        )

    return list(dict.fromkeys(origins))


def configure_cors(app: FastAPI) -> None:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=get_allowed_origins(),
        allow_credentials=False,
        allow_methods=[
            "GET",
            "POST",
            "PUT",
            "PATCH",
            "DELETE",
            "OPTIONS",
        ],
        allow_headers=[
            "Authorization",
            "Content-Type",
            "X-Request-ID",
        ],
        expose_headers=[
            "X-Request-ID",
        ],
        max_age=600,
    )
```

### Features

- 환경변수 기반 Origin 설정
- 쉼표로 구분된 Origin 목록 처리
- 공백 및 빈 문자열 제거
- 중복 Origin 제거
- Wildcard Origin 차단
- 명시적 HTTP Method 및 Header 허용
- JWT Authorization Header 지원
- Request ID 응답 헤더 노출
- Preflight 응답 캐시 설정

## 21. FastAPI Integration

File:

backend/main.py

기존 애플리케이션에 CORS 설정 모듈을 연결했다.

```python
from backend.cors import configure_cors

# Existing FastAPI configuration

app = FastAPI()

app.add_middleware(RequestLoggingMiddleware)

configure_cors(app)
```

CORS 미들웨어를 등록하여 유효한 Preflight 요청을 라우터에 전달하기 전에 처리하도록 구성했다.

## 22. Environment Configuration

File:

.env.example

```dotenv
# CORS
CORS_ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
```

실제 .env 파일은 GitHub에 게시하지 않는다.

현재 코드의 기본값도 동일한 로컬 Origin 목록으로 구성되어 있다.

향후 운영 환경에서는 실제 프론트엔드 주소에 맞는 CORS 정책을 명시적으로 관리한다.

## 23. CORS Preflight Request

브라우저는 특정 Cross-Origin 요청을 전송하기 전에 OPTIONS 요청으로 서버의 허용 정책을 확인한다.

### Request

```http
OPTIONS /health/live HTTP/1.1
Origin: http://localhost:3000
Access-Control-Request-Method: GET
Access-Control-Request-Headers: authorization
```

### Expected Flow

```text
Browser
    |
OPTIONS Preflight
    |
CORSMiddleware
    |
Origin / Method / Header Validation
    |
200 OK or 400 Bad Request
```

허용된 요청의 경우 브라우저는 CORS 응답 헤더를 확인하고 실제 API 요청을 진행할 수 있다.

## 24. Incident — CORS 405 Method Not Allowed

초기 CORS 통합 테스트에서 OPTIONS 요청이 실패했다.

```text
HTTP/1.1 405 Method Not Allowed
allow: GET
```

### Root Cause

backend/main.py에서 configure_cors 함수를 import했지만 실제 호출하지 않았다.

```python
from backend.cors import configure_cors
```

함수를 import하는 것만으로는 미들웨어가 등록되지 않는다.

### Solution

```python
configure_cors(app)
```

FastAPI 애플리케이션 생성 이후 CORS 설정 함수를 호출하도록 수정했다.

별도의 OPTIONS 라우터를 추가하지 않고 미들웨어 등록 문제를 해결했다.

## 25. Local CORS Integration Verification

Windows PowerShell:

```powershell
curl.exe -i -X OPTIONS "http://127.0.0.1:8000/health/live" `
    -H "Origin: http://localhost:3000" `
    -H "Access-Control-Request-Method: GET" `
    -H "Access-Control-Request-Headers: authorization"
```

### Result

```text
HTTP/1.1 200 OK

access-control-allow-methods:
GET, POST, PUT, PATCH, DELETE, OPTIONS

access-control-max-age: 600

access-control-allow-headers:
Accept, Accept-Language, Authorization,
Content-Language, Content-Type, X-Request-ID

access-control-allow-origin:
http://localhost:3000

OK
```

### Before / After

| Test | Before | After |
|---|---|---|
| CORS Preflight | 405 | 200 |
| CORSMiddleware Registration | Missing | Configured |
| Allowed Origin Header | Missing | Present |

미들웨어 등록 문제를 해결한 이후 정상적인 Preflight 응답을 확인했다.

## 26. CORS Automated Tests

File:

tests/test_cors.py

별도의 FastAPI 테스트 애플리케이션을 구성하여 CORS 정책을 검증했다.

### Test Cases

| Test | Purpose |
|---|---|
| test_allowed_origin | 허용된 Origin 응답 |
| test_disallowed_origin | 비허용 Origin의 허용 헤더 미반환 |
| test_allowed_preflight | 정상 Preflight |
| test_disallowed_preflight | 비허용 Origin Preflight |
| test_disallowed_method | 허용되지 않은 Method |
| test_disallowed_header | 허용되지 않은 Header |
| test_request_without_origin | 일반 HTTP 요청 |
| test_wildcard_origin_rejected | Wildcard Origin 거부 |
| test_credentials_not_enabled | Credential 정책 |
| test_exposed_request_id | Request ID 헤더 노출 정책 |

신규 CORS 테스트는 총 10개로 구성했다.

### Execution

```powershell
python -m pytest tests/test_cors.py -v

python -m pytest -q
```

### Result

- 신규 CORS 테스트 통과
- 전체 회귀 테스트 통과

전체 테스트의 정확한 통과 개수는 실행 로그를 통해 추가 확인한다.

별도 테스트 애플리케이션을 사용한 테스트이므로 실제 TripCS 애플리케이션의 미들웨어 등록 여부는 통합 테스트로 별도 검증했다.

## 27. Incident — PowerShell Execution Policy

Windows PowerShell에서 가상환경 활성화 과정 중 PSSecurityException이 발생했다.

### Solution

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned

.\venv\Scripts\Activate.ps1
```

현재 PowerShell 프로세스에만 실행 정책 변경을 적용하여 가상환경을 활성화했다.

## 28. Git Version Control

### Changed Files

```text
.env.example
backend/main.py
backend/cors.py
tests/test_cors.py
```

### Commit and Push

```powershell
git add backend/cors.py backend/main.py tests/test_cors.py .env.example

git commit -m "Day34: Configure CORS middleware and security tests"

git push origin main
```

로컬 테스트 통과 이후 GitHub Push를 완료했다.

GitHub Actions 실행 결과와 EC2의 신규 이미지 자동 배포 여부는 최종 확인이 필요하다.

## 29. Final Target Architecture

```text
Next.js Frontend
http://localhost:3000
    |
HTTPS Request
    |
tripcs.duckdns.org
    |
AWS Security Group
    |
Nginx :443
    |
TLS Termination
Host Filtering
Proxy Headers
    |
FastAPI :8000
    |
CORSMiddleware
    |
Request Logging
JWT Authentication
Rate Limiting
    |
PostgreSQL / Redis
```

### Operational Automation

```text
GitHub Push
    |
GitHub Actions
    |
Test / Build / Security Scan
    |
GHCR
    |
systemd Auto Deploy Timer

EC2 Public IP Change
    |
systemd DDNS Timer
    |
DuckDNS Update

TLS Certificate Renewal
    |
Certbot Scheduled Task
    |
Deploy Hook
    |
Nginx Reload
```

## 30. Production Verification Commands

### Deployed Git Revision

```bash
sudo docker inspect tripcs-api-1 \
    --format '{{index .Config.Labels "org.opencontainers.image.revision"}}'
```

Windows:

```powershell
git rev-parse HEAD
```

### HTTPS Readiness

```powershell
curl.exe "https://tripcs.duckdns.org/health/ready"
```

### HTTP Redirect

```powershell
curl.exe -I "http://tripcs.duckdns.org/health/ready"
```

Expected: HTTP 308 Permanent Redirect.

### Allowed Origin

```powershell
curl.exe -i -X OPTIONS "https://tripcs.duckdns.org/health/live" `
    -H "Origin: http://localhost:3000" `
    -H "Access-Control-Request-Method: GET" `
    -H "Access-Control-Request-Headers: authorization"
```

Expected: HTTP 200 with Access-Control-Allow-Origin.

### Disallowed Origin

```powershell
curl.exe -i -X OPTIONS "https://tripcs.duckdns.org/health/live" `
    -H "Origin: https://unknown.example.com" `
    -H "Access-Control-Request-Method: GET"
```

Expected: HTTP 400.

위 명령어는 운영 서버 최종 검증을 위한 절차이며 실제 성공 결과와 구분한다.

## 31. Final Verification Status

| Test | Result |
|---|---|
| EC2 Restart Recovery | PASSED |
| Database Readiness | PASSED |
| Redis Readiness | PASSED |
| DDNS Repeated Execution | PASSED |
| DDNS After Public IP Change | PASSED |
| Certbot Installation | PASSED |
| ACME Internal Verification | PASSED |
| HTTP API Blocking | PASSED |
| ACME Firewall Troubleshooting | PASSED |
| TLS Certificate Issuance | PASSED |
| CORS Middleware Implementation | PASSED |
| CORS 405 Troubleshooting | PASSED |
| Local Allowed Preflight | PASSED |
| CORS pytest | PASSED — self-reported |
| Regression pytest | PASSED — self-reported |
| GitHub Push | COMPLETED — self-reported |
| Production HTTPS | Pending Verification |
| HTTP 308 Redirect | Pending Verification |
| Certificate Renewal Dry Run | Pending Verification |
| GitHub Actions | Pending Verification |
| New Image Auto Deployment | Pending Verification |
| Production CORS | Pending Verification |

## 32. Limitations & Future Improvements

- 운영 서버 HTTPS 및 CORS 최종 통합 테스트
- 인증서 자동 갱신 타이머 및 Deploy Hook 검증
- 실제 인증서 갱신 결과 확인
- 운영 환경 전용 Origin 허용 목록 설정
- Origin 환경변수 형식 및 운영 설정 검증 강화
- 미처리 서버 오류 응답에 대한 CORS 정책 검토
- 실제 브라우저 환경의 JWT API 요청 테스트
- Swagger UI 운영 접근 정책 검토
- HSTS 적용 검토
- HTTPS 환경에서 OAuth Redirect URI 갱신
- Docker Gateway 변경 대응
- AWS Budgets 비용 알림 설정
- 노출된 DuckDNS 토큰 재발급 최종 확인

EC2가 중지되어 있는 동안에는 DDNS, 자동 배포 및 인증서 갱신 작업이 실행되지 않는다.

## 33. What I Learned

Day34에서는 HTTPS 통신을 위한 TLS 인증서를 발급하고 Nginx 기반 TLS Termination 구조를 설계했다.

인증서 발급 과정에서 AWS Security Group의 HTTP 접근 제한으로 발생한 ACME Connection Timeout 문제를 분석하고 해결했다.

FastAPI에서는 환경변수 기반 CORS 설정 모듈을 구현하여 향후 Next.js 프론트엔드와의 API 통신을 준비했다.

CORS 통합 테스트 중 발생한 405 오류를 분석하여 설정 함수 호출 누락을 발견하고 미들웨어 등록 문제를 해결했다.

신규 CORS 테스트와 전체 회귀 테스트를 실행하고 GitHub Push를 완료했다.

# Day35 — Next.js Frontend Initialization & API Integration

## 1. 학습 목표

- React, TypeScript, Next.js 기본 개념 이해
- Node.js 및 npm 개발 환경 구축
- Next.js App Router 프로젝트 생성
- Tailwind CSS 기반 메인 페이지 구현
- Monorepo 프로젝트 구조 구성
- 환경변수 기반 API 주소 관리
- TypeScript API 응답 타입 정의
- 공통 API Client 구현
- React useState 기반 상태 관리
- 비동기 API 통신 및 예외 처리
- 로컬 FastAPI 백엔드 연동
- AWS EC2 HTTPS API 연동
- 브라우저 Network 개발자 도구 활용
- ESLint 및 TypeScript 검사
- Next.js Production Build
- 프론트엔드 전용 CI 파이프라인 설계

## 2. 기술 스택

| Technology | Purpose |
|---|---|
| Next.js 16.5.0 | React 기반 웹 프레임워크 |
| React | 컴포넌트 기반 UI |
| TypeScript | 정적 타입 검사 |
| Tailwind CSS | UI 스타일링 |
| Node.js | JavaScript 실행 환경 |
| npm | 패키지 관리 |
| Turbopack | 개발 번들러 |
| ESLint | 코드 품질 검사 |
| Fetch API | HTTP API 통신 |
| FastAPI | 백엔드 REST API |
| PostgreSQL | 데이터베이스 |
| Redis | 캐싱 및 Rate Limiting |
| AWS EC2 | 클라우드 백엔드 |
| Nginx | Reverse Proxy |
| Let's Encrypt | TLS 인증서 |
| DuckDNS | Dynamic DNS |
| GitHub Actions | CI 자동화 |

## 3. Frontend Development Environment

Windows PowerShell에서 Node.js 및 npm 기반 프론트엔드 개발 환경을 구성했다.

```powershell
node --version

npm.cmd --version

npx.cmd --version
```

PowerShell의 스크립트 실행 정책 문제를 피하기 위해 npm.cmd와 npx.cmd를 사용했다.

## 4. Next.js Project Initialization

기존 TripCS 저장소 내부에 frontend 디렉터리를 생성했다.

```powershell
cd D:\coding\trip_planner

npx.cmd create-next-app@latest frontend --typescript --tailwind --eslint --app --src-dir --use-npm --import-alias "@/*" --yes
```

### Project Configuration

| Option | Description |
|---|---|
| --typescript | TypeScript 사용 |
| --tailwind | Tailwind CSS 사용 |
| --eslint | ESLint 설정 |
| --app | App Router 사용 |
| --src-dir | src 디렉터리 구조 |
| --use-npm | npm 패키지 관리자 |
| --import-alias | 절대 경로 import 설정 |

## 5. Development Server

```powershell
cd D:\coding\trip_planner\frontend

npm.cmd run dev
```

### Result

```text
Next.js 16.5.0 (Turbopack)

Local: http://localhost:3000

Ready in 401ms
```

추가적으로 다음 기능이 활성화된 것을 확인했다.

- Cache Components
- Partial Prefetching

파일시스템 성능 관련 Slow filesystem detected 경고가 발생했지만 개발 서버는 정상적으로 실행되었다.

개발 서버의 외부 노출을 줄이기 위해 localhost 바인딩 방식을 사용하도록 구성했다.

```powershell
npm.cmd run dev -- --hostname 127.0.0.1
```

## 6. Monorepo Architecture

기존 백엔드 저장소에 프론트엔드를 추가하는 Monorepo 구조를 선택했다.

```text
trip_planner/
├── .github/
│   └── workflows/
├── alembic/
├── backend/
├── tests/
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   ├── package-lock.json
│   ├── tsconfig.json
│   ├── next.config.ts
│   ├── .gitignore
│   ├── .env.local
│   └── .env.example
├── Dockerfile
├── .dockerignore
├── .gitignore
└── requirements.txt
```

### Advantages

- 프론트엔드와 백엔드 코드 통합 관리
- API 변경과 UI 변경 이력 관리
- 하나의 GitHub 저장소 활용
- 프론트엔드 및 백엔드 CI 분리 가능
- 통합 프로젝트 문서 관리

기존 FastAPI 프로젝트 구조는 변경하지 않았다.

## 7. Frontend Directory Structure

```text
frontend/src/
├── app/
│   ├── page.tsx
│   ├── layout.tsx
│   └── globals.css
├── components/
│   └── HealthStatus.tsx
├── lib/
│   └── api.ts
└── types/
    └── health.ts
```

| Directory | Responsibility |
|---|---|
| app | 페이지 및 라우팅 |
| components | 재사용 가능한 UI |
| lib | 공통 API 및 유틸리티 로직 |
| types | TypeScript 데이터 타입 정의 |

백엔드의 Router, Service, Schema 분리와 마찬가지로 프론트엔드에서도 관심사를 분리했다.

## 8. Next.js App Router

Next.js App Router는 파일 시스템 기반 라우팅을 제공한다.

```text
src/app/page.tsx
→ /

src/app/login/page.tsx
→ /login

src/app/trips/page.tsx
→ /trips

src/app/trips/[id]/page.tsx
→ /trips/1
```

Day35에서는 메인 페이지를 구현했으며 로그인, 여행 관리 등의 추가 페이지는 이후 구현할 예정이다.

## 9. Environment Configuration

환경변수를 통해 백엔드 API 주소를 관리했다.

File: frontend/.env.local

### Local Development

```dotenv
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000
```

### Cloud Integration

```dotenv
NEXT_PUBLIC_API_BASE_URL=https://tripcs.duckdns.org
```

API 주소를 변경할 때 애플리케이션 코드를 직접 수정하지 않고 환경변수로 관리할 수 있도록 구성했다.

NEXT_PUBLIC_ 접두사가 붙은 환경변수는 브라우저에 공개될 수 있으므로 다음과 같은 비밀값을 저장하지 않는다.

- JWT Secret Key
- PostgreSQL Password
- OAuth Client Secret
- DuckDNS Token
- TLS Private Key

## 10. TypeScript API Response Types

File: frontend/src/types/health.ts

```typescript
export interface HealthResponse {
  status: string;
}

export interface ReadinessResponse {
  status: string;
  services: {
    database: string;
    redis: string;
  };
}
```

기존 FastAPI Readiness API 응답 구조를 기준으로 TypeScript 타입을 정의했다.

### Expected API Response

```json
{
  "status": "ok",
  "services": {
    "database": "up",
    "redis": "up"
  }
}
```

TypeScript interface를 통해 프론트엔드에서 사용하는 데이터 구조를 명시적으로 관리한다.

TypeScript의 정적 타입은 실제 JSON 응답을 런타임에 검증하지 않으므로 별도의 응답 검증 기능은 향후 개선한다.

## 11. Common API Client

File: frontend/src/lib/api.ts

```typescript
import type {
  HealthResponse,
  ReadinessResponse,
} from "@/types/health";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "http://127.0.0.1:8000"
).replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);

  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }

  const response = await fetch(
    `${API_BASE_URL}${path}`,
    {
      ...options,
      headers,
      cache: "no-store",
      signal:
        options.signal ?? AbortSignal.timeout(10000),
    },
  );

  if (!response.ok) {
    throw new ApiError(
      response.status,
      `API request failed: ${response.status}`,
    );
  }

  return (await response.json()) as T;
}

export function getHealth(): Promise<HealthResponse> {
  return apiFetch<HealthResponse>("/health/live");
}

export function getReadiness(): Promise<ReadinessResponse> {
  return apiFetch<ReadinessResponse>("/health/ready");
}
```

### API Client Features

- 환경변수 기반 Base URL 관리
- URL 마지막 슬래시 제거
- Generic 기반 응답 타입 관리
- 공통 HTTP 요청 헤더 처리
- HTTP 상태 코드 검사
- 사용자 정의 API 예외
- 캐시 사용 제한
- 기본 10초 요청 Timeout
- 비동기 JSON 응답 처리

호출자가 별도의 AbortSignal을 전달한 경우 해당 Signal을 사용한다.

현재 API Client는 JSON 응답을 전제로 구현했다. HTTP 204 No Content, 파일 응답, 런타임 스키마 검증 등의 처리는 이후 추가한다.

## 12. Generic API Design

TypeScript Generic을 사용하여 하나의 API 함수에서 여러 응답 타입을 처리하도록 설계했다.

```typescript
apiFetch<HealthResponse>("/health/live");

apiFetch<ReadinessResponse>("/health/ready");
```

향후 회원가입, 로그인, 여행 CRUD 및 장소 검색 API에서도 동일한 공통 요청 함수를 활용할 예정이다.

## 13. API Error Handling

Fetch API는 HTTP 400, 404, 500, 503 등의 응답을 받더라도 자동으로 예외를 발생시키지 않는다.

따라서 response.ok를 명시적으로 확인했다.

```typescript
if (!response.ok) {
  throw new ApiError(
    response.status,
    `API request failed: ${response.status}`,
  );
}
```

HTTP 상태 코드를 포함하는 사용자 정의 예외를 통해 API 요청 실패를 처리할 수 있도록 구성했다.

네트워크 연결 실패 및 Timeout 오류는 fetch에서 발생한 예외를 컴포넌트에서 처리한다.

## 14. React HealthStatus Component

File: frontend/src/components/HealthStatus.tsx

```tsx
"use client";

import { useState } from "react";
import { API_BASE_URL, getReadiness } from "@/lib/api";
import type { ReadinessResponse } from "@/types/health";

export default function HealthStatus() {
  const [health, setHealth] =
    useState<ReadinessResponse | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function checkHealth() {
    setLoading(true);
    setError(null);
    setHealth(null);

    try {
      const data = await getReadiness();
      setHealth(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unknown error occurred",
      );
    } finally {
      setLoading(false);
    }
  }

  const services = [
    {
      name: "FastAPI",
      connected: health?.status === "ok",
    },
    {
      name: "PostgreSQL",
      connected: health?.services.database === "up",
    },
    {
      name: "Redis",
      connected: health?.services.redis === "up",
    },
  ];

  return (
    <section className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-xl font-bold text-slate-900">
        Backend Connection
      </h2>

      <p className="mt-2 break-all text-sm text-slate-500">
        {API_BASE_URL}
      </p>

      <div className="mt-6 space-y-3">
        {services.map((service) => (
          <div
            key={service.name}
            className="flex items-center justify-between rounded-lg bg-slate-50 p-4"
          >
            <span className="font-medium text-slate-700">
              {service.name}
            </span>

            <span
              className={`text-sm font-semibold ${
                service.connected
                  ? "text-emerald-600"
                  : "text-slate-500"
              }`}
            >
              {loading
                ? "Checking..."
                : service.connected
                  ? "Connected"
                  : health
                    ? "Unavailable"
                    : "Unknown"}
            </span>
          </div>
        ))}
      </div>

      {error && (
        <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <button
        type="button"
        onClick={checkHealth}
        disabled={loading}
        className="mt-6 w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? "Checking..." : "Check Connection"}
      </button>
    </section>
  );
}
```

## 15. React State Management

React useState를 활용하여 API 요청 상태를 관리했다.

```tsx
const [health, setHealth] =
  useState<ReadinessResponse | null>(null);

const [loading, setLoading] = useState(false);

const [error, setError] =
  useState<string | null>(null);
```

| State | Responsibility |
|---|---|
| health | 백엔드 Readiness 응답 |
| loading | API 요청 진행 여부 |
| error | API 요청 오류 메시지 |

상태 변경에 따라 React가 컴포넌트를 다시 렌더링하도록 구성했다.

## 16. Client Component

HealthStatus 컴포넌트는 상태 관리와 사용자 클릭 이벤트를 사용하므로 Client Component로 정의했다.

```tsx
"use client";
```

메인 페이지는 별도의 Client Component 선언 없이 HealthStatus를 포함하도록 구성했다.

브라우저 상호작용이 필요한 영역을 Client Component로 분리하여 페이지 전체를 불필요하게 Client Component로 변경하지 않았다.

## 17. Async Request Lifecycle

```text
User Click
    |
setLoading(true)
    |
getReadiness()
    |
apiFetch()
    |
FastAPI Request
    |
    +-- Success
    |      |
    |      setHealth(data)
    |
    +-- Failure
           |
           setError(message)
    |
finally
    |
setLoading(false)
    |
React Re-render
```

try, catch, finally를 활용하여 성공 및 실패 여부와 관계없이 로딩 상태를 종료하도록 구현했다.

요청 진행 중에는 버튼을 비활성화하여 일반적인 반복 클릭을 제한했다.

## 18. Conditional Rendering

```tsx
{error && (
  <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
    {error}
  </div>
)}
```

오류 상태가 존재할 때만 오류 메시지를 표시한다.

| UI Status | Meaning |
|---|---|
| Unknown | 연결 상태 미확인 |
| Checking... | API 요청 진행 중 |
| Connected | 성공 응답에서 정상 상태 확인 |
| Unavailable | 성공 응답에서 비정상 상태 확인 |

Readiness API가 HTTP 503을 반환하는 경우에는 ApiError가 발생하므로 각 서비스는 Unknown으로 표시되고 오류 메시지가 출력된다.

향후 503 응답 본문을 파싱하여 장애가 발생한 개별 서비스를 표시하도록 개선할 예정이다.

## 19. TripCS Main Page

File: frontend/src/app/page.tsx

```tsx
import HealthStatus from "@/components/HealthStatus";

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-800 bg-slate-900 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <span className="text-2xl font-bold">
            TripCS
          </span>

          <span className="text-sm text-slate-300">
            Developer v0.1
          </span>
        </div>
      </header>

      <section className="mx-auto flex max-w-6xl flex-col items-center px-6 py-20">
        <span className="mb-4 rounded-full bg-blue-100 px-4 py-2 text-sm font-medium text-blue-700">
          Your Travel Companion
        </span>

        <h1 className="text-center text-4xl font-bold tracking-tight sm:text-5xl">
          Plan your next trip.
        </h1>

        <p className="mt-4 max-w-lg text-center text-slate-500">
          Create trips, organize schedules, discover
          new places, and manage your travel plans.
        </p>

        <div className="mt-12 flex w-full justify-center">
          <HealthStatus />
        </div>
      </section>

      <footer className="py-8 text-center text-sm text-slate-400">
        TripCS — FastAPI & Next.js
      </footer>
    </main>
  );
}
```

### UI Features

- TripCS 브랜드 헤더
- 여행 계획 서비스 소개
- 반응형 Tailwind CSS 레이아웃
- 백엔드 연결 상태 카드
- API 요청 버튼
- 로딩 및 오류 메시지 표시

## 20. Local Development Architecture

```text
Windows Development Environment

Browser
    |
Next.js :3000
    |
Fetch API
    |
FastAPI :8000
    |
    +-- PostgreSQL
    +-- Redis
```

### Frontend

```powershell
cd D:\coding\trip_planner\frontend

npm.cmd run dev -- --hostname 127.0.0.1
```

### Backend

```powershell
cd D:\coding\trip_planner

.\venv\Scripts\Activate.ps1

python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```

로컬 백엔드의 PostgreSQL 및 Redis 의존 서비스도 실행되어 있어야 한다.

## 21. Incident — HTTP 503 Service Unavailable

초기 프론트엔드 연동 과정에서 다음 오류가 발생했다.

```text
API request failed: 503
```

### Analysis

프론트엔드에서 API 요청을 전송하고 HTTP 응답을 수신한 것은 확인되었다.

따라서 단순한 프론트엔드 렌더링 오류가 아니라 백엔드의 Readiness 상태 문제로 판단했다.

### Cause

Docker 실행 환경이 중지된 상태였다.

PostgreSQL과 Redis 중 어느 서비스가 직접적인 장애 원인이었는지는 개별 로그로 확정하지 않았다.

### Solution

Docker Desktop을 실행하고 백엔드 의존 서비스의 실행 환경을 복구했다.

### Result

```text
FastAPI      Connected
PostgreSQL   Connected
Redis        Connected
```

로컬 프론트엔드와 백엔드 연동에 성공했다.

또한 API Client의 HTTP 오류 처리와 React의 오류 메시지 표시 기능이 정상적으로 동작하는 것을 확인했다.

## 22. Browser Developer Tools

브라우저 개발자 도구의 Network 탭을 활용하여 API 요청을 분석하는 절차를 학습했다.

### Verification Items

- Request URL
- Request Method
- HTTP Status Code
- Request Headers
- Response Headers
- JSON Response
- CORS Response Headers

Day34에서 구성한 CORS 정책을 실제 브라우저 환경의 API 통신에 활용했다.

## 23. Frontend Quality Check

### ESLint

```powershell
npm.cmd run lint
```

### TypeScript

```powershell
npx.cmd tsc --noEmit
```

### Production Build

```powershell
npm.cmd run build
```

로컬 코드 검사와 Production Build를 완료했다.

각 명령어의 상세 실행 로그 및 빌드 시간은 별도로 기록하지 않았다.

## 24. Git Ignore Configuration

프론트엔드 개발 환경의 의존성, 빌드 결과물 및 로컬 환경변수 파일을 Git에서 제외했다.

```gitignore
# Frontend
frontend/node_modules/
frontend/.next/
frontend/out/
frontend/.env*
!frontend/.env.example
frontend/*.tsbuildinfo
```

Next.js에서 생성한 frontend/.gitignore의 환경변수 제외 규칙도 함께 확인해야 한다.

필요한 경우 다음 예외 규칙을 추가한다.

```gitignore
!.env.example
```

### Environment Example

File: frontend/.env.example

```dotenv
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000
```

실제 로컬 환경 설정 대신 예시 파일을 공유하도록 구성했다.

## 25. Docker Build Context Optimization

기존 백엔드 Docker 이미지에 불필요한 프론트엔드 파일이 포함되지 않도록 .dockerignore를 수정했다.

```dockerignore
# Frontend excluded from backend Docker image
frontend/
```

### Advantages

- Docker Build Context 크기 감소
- node_modules 포함 방지
- Next.js 빌드 결과물 포함 방지
- 백엔드와 프론트엔드 빌드 환경 분리
- 불필요한 파일 복사 방지

현재는 백엔드 전용 Dockerfile을 유지하며 프론트엔드 컨테이너 및 배포 환경은 이후 별도로 구성한다.

## 26. AWS Cloud Backend Integration

로컬 백엔드 연결을 완료한 이후 AWS EC2 운영 백엔드와 연결했다.

```dotenv
NEXT_PUBLIC_API_BASE_URL=https://tripcs.duckdns.org
```

환경변수를 변경하고 Next.js 개발 서버에 반영했다.

### Cloud Architecture

```text
Windows Browser
    |
Next.js localhost:3000
    |
HTTPS Request
    |
tripcs.duckdns.org
    |
AWS Security Group
    |
Nginx :443
    |
FastAPI :8000
    |
CORSMiddleware
    |
PostgreSQL / Redis
```

Day34에서 발급한 TLS 인증서와 CORS 구성을 활용하여 실제 프론트엔드에서 원격 API 연결을 검증했다.

## 27. Incident — Cloud API Timeout

AWS 백엔드로 API 주소를 변경한 이후 다음 오류가 발생했다.

```text
signal timed out
```

### Analysis

API Client에 설정한 AbortSignal.timeout(10000)에 의해 제한 시간 내 응답을 받지 못한 요청이 취소되었다.

### Root Cause

AWS EC2 인스턴스가 중지되어 있었다.

### Solution

AWS 콘솔에서 EC2 인스턴스를 시작했다.

### Public IPv4 Change

| Day | Public IPv4 |
|---|---|
| Day33 | 3.106.54.5 |
| Day34 | 13.239.3.40 |
| Day35 | 43.220.4.48 |

퍼블릭 IP 주소가 변경되었지만 DuckDNS 도메인은 기존 주소를 유지했다.

프론트엔드 코드에서 새로운 IP 주소를 직접 지정하지 않고 동일한 HTTPS 도메인을 사용했다.

### Result

AWS EC2 시작 이후 원격 백엔드 연결에 성공했다.

Timeout 설정을 변경하거나 CORS 정책을 완화하지 않고 서버 실행 환경 문제를 해결했다.

DDNS 갱신 로그 및 운영 이미지 Git Revision은 이번 연동 과정에서 별도로 확인하지 않았다.

## 28. Local and Cloud Environment Separation

| Component | Local Development | Cloud Integration |
|---|---|---|
| Next.js | Required | Required |
| Local FastAPI | Required | Not required |
| Docker Desktop | Required for local dependencies | Not required |
| AWS EC2 | Not required | Required |
| API URL | http://127.0.0.1:8000 | https://tripcs.duckdns.org |

평소 개발에서는 로컬 백엔드를 활용하고 원격 통합 테스트가 필요할 때 AWS EC2를 실행하는 방식을 선택했다.

이를 통해 클라우드 서버 사용 시간을 줄일 수 있다.

EC2 중지 상태에서도 스토리지 등 일부 AWS 리소스 비용이 발생할 수 있으므로 비용 관리는 별도로 필요하다.

## 29. Frontend CI Design

기존 백엔드 CI/CD와 별도로 프론트엔드 품질 검사 워크플로를 설계했다.

```text
GitHub Push
    |
Frontend CI
    |
    +-- Checkout
    +-- Setup Node.js
    +-- npm ci
    +-- ESLint
    +-- Next.js Type Generation
    +-- TypeScript Check
    +-- Production Build
```

프론트엔드 CI에서는 실제 AWS 서버 연결을 요구하지 않도록 설계했다.

프론트엔드 배포는 이후 별도 단계에서 구현할 예정이다.

## 30. Node.js Version Management

로컬에서 사용하는 Node.js 버전을 CI에서도 사용할 수 있도록 .nvmrc 파일을 생성하는 방식을 선택했다.

```powershell
cd frontend

(node -p "process.versions.node") |
    Set-Content -Encoding ascii .nvmrc
```

Node.js 버전을 명시적으로 관리하여 로컬 및 CI 실행 환경의 차이를 줄인다.

## 31. Frontend GitHub Actions Workflow

File: .github/workflows/frontend-ci.yml

다음은 Day35에서 설계한 워크플로이다.

```yaml
name: Frontend CI

on:
  push:
    branches: [main]
    paths:
      - "frontend/**"
      - ".github/workflows/frontend-ci.yml"

  pull_request:
    branches: [main]
    paths:
      - "frontend/**"
      - ".github/workflows/frontend-ci.yml"

  workflow_dispatch:

permissions:
  contents: read

jobs:
  frontend-check:
    name: Frontend Quality Check

    runs-on: ubuntu-latest
    timeout-minutes: 15

    defaults:
      run:
        working-directory: frontend

    env:
      NEXT_TELEMETRY_DISABLED: "1"
      NEXT_PUBLIC_API_BASE_URL: "http://127.0.0.1:8000"

    steps:
      - name: Checkout repository
        uses: actions/checkout@v6
        with:
          persist-credentials: false

      - name: Setup Node.js
        uses: actions/setup-node@v7
        with:
          node-version-file: frontend/.nvmrc
          cache: npm
          cache-dependency-path: frontend/package-lock.json

      - name: Install dependencies
        run: npm ci

      - name: Run ESLint
        run: npm run lint

      - name: Generate Next.js types
        run: npx --no-install next typegen

      - name: Run TypeScript check
        run: npx --no-install tsc --noEmit

      - name: Build Next.js application
        run: npm run build
```

### CI Features

- 프론트엔드 변경 경로 기반 실행
- Push 및 Pull Request 검증
- 수동 실행 지원
- 최소 GitHub Token 권한
- Node.js 버전 관리
- npm 다운로드 캐시 활용
- package-lock.json 기반 의존성 설치
- ESLint 검사
- TypeScript 검사
- Production Build 검사
- 작업 실행 시간 제한

실제 워크플로 파일 등록 및 GitHub Actions 성공 여부는 최종 확인이 필요하다.

## 32. npm install vs npm ci

| Feature | npm install | npm ci |
|---|---|---|
| General Development | Yes | Possible |
| CI Environment | Possible | Recommended |
| Lockfile Required | No | Yes |
| Lockfile Modification | Possible | No |
| Existing node_modules Removal | Not guaranteed | Yes |

CI에서는 package-lock.json을 기준으로 일관된 의존성 환경을 구성하기 위해 npm ci를 사용한다.

## 33. Git Version Control

### Planned Commit

```powershell
cd D:\coding\trip_planner

git add frontend .gitignore .dockerignore .github/workflows/frontend-ci.yml

git --no-pager diff --cached --stat

git commit -m "Day35: Initialize Next.js frontend and CI pipeline"

git push origin main
```

Git 등록 전 다음 항목이 포함되지 않았는지 확인한다.

- node_modules
- .next
- .env.local
- 기타 비밀값 파일

Day35의 GitHub Push 및 CI 결과는 추가 확인이 필요하다.

## 34. Final Architecture

```text
TripCS Monorepo
    |
    +-- Frontend
    |      |
    |      Next.js
    |      React
    |      TypeScript
    |      Tailwind CSS
    |      |
    |      API Client
    |
    +-- Backend
           |
           FastAPI
           PostgreSQL
           Redis

Development Environment
    |
    +-- Local API
    |
    +-- AWS HTTPS API

CI Architecture
    |
    +-- Backend CI/CD
    |      pytest
    |      Docker Build
    |      Trivy Scan
    |      GHCR
    |      EC2 Auto Deploy
    |
    +-- Frontend CI
           npm ci
           ESLint
           TypeScript
           Next.js Build
```

## 35. Final Verification

| Test | Result |
|---|---|
| Node.js Development Environment | PASSED |
| Next.js Initialization | PASSED |
| Next.js Development Server | PASSED |
| TypeScript Response Types | IMPLEMENTED |
| Common API Client | IMPLEMENTED |
| React HealthStatus Component | PASSED |
| Tailwind CSS Main Page | PASSED |
| HTTP 503 Error Handling | PASSED |
| Request Timeout Handling | PASSED |
| Local FastAPI Integration | PASSED |
| Local Database Integration | PASSED |
| Local Redis Integration | PASSED |
| Browser CORS Integration | PASSED |
| ESLint | PASSED — self-reported |
| TypeScript Check | PASSED — self-reported |
| Production Build | PASSED — self-reported |
| Git Ignore Configuration | COMPLETED — self-reported |
| Docker Ignore Configuration | COMPLETED — self-reported |
| AWS HTTPS API Integration | PASSED — self-reported |
| Frontend CI Design | COMPLETED |
| Frontend GitHub Push | Pending Verification |
| Frontend GitHub Actions | Pending Verification |

## 36. Limitations & Future Improvements

- 프론트엔드 전용 CI 실제 실행 검증
- API Client 런타임 응답 검증
- HTTP 204 No Content 응답 처리
- API 오류 응답 본문 파싱
- 서비스별 Readiness 실패 상태 표시
- 사용자 친화적인 오류 메시지
- JWT Authorization Header 자동 처리
- 로그인 상태 관리
- 회원가입 및 로그인 UI
- 공통 Navbar 및 Layout
- 여행 관리 페이지
- 프론트엔드 단위 및 통합 테스트
- 운영 환경 API 주소 필수 검증
- 프론트엔드 Production Deployment
- Day34 TLS 인증서 자동 갱신 모의 테스트 최종 확인

현재 구현한 UI는 개발 및 API 연동 검증을 위한 초기 화면이며 완성된 여행 관리 서비스는 아니다.

## 37. What I Learned

Day35에서는 기존 FastAPI 백엔드에 연결할 Next.js 프론트엔드 개발 환경을 구축했다.

React 컴포넌트, TypeScript 타입, Tailwind CSS, 환경변수 관리 및 Fetch API 기반 HTTP 통신을 학습했다.

공통 API Client를 구현하여 HTTP 오류, Timeout 및 JSON 응답을 일관된 방식으로 처리할 수 있도록 구성했다.

React useState를 활용하여 API 요청의 로딩, 성공 및 실패 상태를 화면에 표시했다.

초기 로컬 연결 과정에서 HTTP 503 오류가 발생했으며 Docker 실행 환경을 복구하여 해결했다.

AWS 원격 연결 과정에서는 EC2 인스턴스 중지로 Timeout 오류가 발생했으며 인스턴스를 시작하여 HTTPS API 연결에 성공했다.

기존 백엔드에서 구현했던 Healthcheck, HTTPS, CORS, DDNS 기능을 실제 프론트엔드 통신에 활용했다.

# Day36 — Common Layout, Navigation & Routing

## 1. 학습 목표

- Next.js App Router 기반 페이지 구조 설계
- Root Layout을 활용한 공통 UI 구성
- 재사용 가능한 Navbar 및 Footer 구현
- Next.js Link 기반 페이지 이동
- usePathname을 활용한 활성 메뉴 관리
- React useState 기반 모바일 메뉴 구현
- Tailwind CSS 반응형 디자인
- React Props 기반 컴포넌트 재사용
- 페이지별 Metadata 설정
- Suspense 기반 Fallback UI 구성
- 사용자 정의 404 페이지 구현
- 웹 접근성을 고려한 Navigation 설계
- 개발 및 Production 환경 검증
- 기존 FastAPI 연동 기능 유지

## 2. 기술 스택

| Technology | Purpose |
|---|---|
| Next.js | 프론트엔드 웹 프레임워크 |
| React | 컴포넌트 기반 UI |
| TypeScript | 정적 타입 검사 |
| Tailwind CSS | 스타일링 및 반응형 디자인 |
| Next.js App Router | 파일 시스템 기반 라우팅 |
| Next.js Link | 클라이언트 사이드 내비게이션 |
| usePathname | 현재 URL 경로 확인 |
| useState | 모바일 메뉴 상태 관리 |
| Suspense | 렌더링 대기 상태 처리 |
| FastAPI | 백엔드 REST API |
| ESLint | 코드 품질 검사 |
| GitHub Actions | CI 자동화 |

## 3. Development Environment

Day35에서 구축한 Next.js 개발 환경을 그대로 활용했다.

```powershell
cd D:\coding\trip_planner\frontend

npm.cmd run dev -- --hostname 127.0.0.1
```

Frontend URL:

```text
http://localhost:3000
```

Local Backend URL:

```text
http://127.0.0.1:8000
```

File: frontend/.env.local

```dotenv
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000
```

Day36은 페이지 구조와 UI 개발 중심이므로 AWS EC2 실행 없이 개발할 수 있도록 구성했다.

기존 HealthStatus API 연결 테스트가 필요한 경우에만 로컬 백엔드와 의존 서비스를 실행한다.

## 4. Project Structure

```text
frontend/
├── public/
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── globals.css
│   │   ├── not-found.tsx
│   │   ├── login/
│   │   │   └── page.tsx
│   │   ├── register/
│   │   │   └── page.tsx
│   │   ├── trips/
│   │   │   └── page.tsx
│   │   └── favorites/
│   │       └── page.tsx
│   ├── components/
│   │   ├── Navbar.tsx
│   │   ├── Footer.tsx
│   │   ├── PagePlaceholder.tsx
│   │   └── HealthStatus.tsx
│   ├── lib/
│   │   └── api.ts
│   └── types/
│       └── health.ts
├── package.json
├── package-lock.json
└── tsconfig.json
```

### Directory Responsibilities

| Directory | Responsibility |
|---|---|
| app | 페이지 및 라우팅 |
| components | 재사용 가능한 UI 컴포넌트 |
| lib | 공통 API 및 유틸리티 로직 |
| types | TypeScript 데이터 타입 정의 |
| public | 정적 리소스 |

기존 Day35에서 구현한 API Client, HealthStatus 및 API 응답 타입을 유지하면서 공통 UI 구조를 추가했다.

## 5. Common Layout Architecture

기존에는 메인 페이지 내부에서 Header와 Footer를 직접 관리했다.

페이지가 증가할 경우 동일한 Header와 Footer 코드가 반복되는 문제가 발생할 수 있다.

이를 해결하기 위해 Next.js Root Layout을 활용했다.

```text
RootLayout
    |
    +-- Navbar
    |
    +-- main
    |     |
    |     +-- children
    |           |
    |           +-- Home
    |           +-- Login
    |           +-- Register
    |           +-- Trips
    |           +-- Favorites
    |           +-- NotFound
    |
    +-- Footer
```

### Advantages

- 공통 UI 코드 중복 제거
- 일관된 페이지 디자인
- 컴포넌트 재사용
- 유지보수성 향상
- 페이지 추가 시 공통 레이아웃 자동 적용
- 클라이언트 사이드 페이지 이동 시 공유 레이아웃 유지

## 6. Navbar Component

File: frontend/src/components/Navbar.tsx

```tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const navigation = [
  { name: "홈", href: "/" },
  { name: "내 여행", href: "/trips" },
  { name: "즐겨찾기", href: "/favorites" },
  { name: "로그인", href: "/login" },
  { name: "회원가입", href: "/register" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  function isActive(href: string) {
    if (href === "/") {
      return pathname === "/";
    }

    return (
      pathname === href ||
      pathname.startsWith(`${href}/`)
    );
  }

  function linkClass(href: string) {
    if (href === "/register") {
      return isActive(href)
        ? "rounded-lg bg-blue-500 px-4 py-2 font-semibold text-white"
        : "rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-500";
    }

    return `rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive(href)
        ? "bg-slate-800 text-blue-400"
        : "text-slate-300 hover:bg-slate-800 hover:text-white"
    }`;
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800 bg-slate-900 text-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link
          href="/"
          onClick={() => setMenuOpen(false)}
          className="text-2xl font-bold tracking-tight"
        >
          Trip<span className="text-blue-400">CS</span>
        </Link>

        <nav
          aria-label="주 메뉴"
          className="hidden items-center gap-2 md:flex"
        >
          {navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={linkClass(item.href)}
              aria-current={
                isActive(item.href) ? "page" : undefined
              }
            >
              {item.name}
            </Link>
          ))}
        </nav>

        <button
          type="button"
          aria-label={menuOpen ? "메뉴 닫기" : "메뉴 열기"}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="rounded-lg border border-slate-700 px-3 py-2 text-sm md:hidden"
        >
          {menuOpen ? "닫기 ✕" : "메뉴 ☰"}
        </button>
      </div>

      <nav
        id="mobile-menu"
        aria-label="모바일 메뉴"
        hidden={!menuOpen}
        className="space-y-2 border-t border-slate-800 px-6 py-4 md:hidden"
      >
        {navigation.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`block ${linkClass(item.href)}`}
            onClick={() => setMenuOpen(false)}
            aria-current={
              isActive(item.href) ? "page" : undefined
            }
          >
            {item.name}
          </Link>
        ))}
      </nav>
    </header>
  );
}
```

### Navbar Features

- 공통 TripCS 브랜드 표시
- 메뉴 데이터 배열 관리
- Next.js Link 기반 페이지 이동
- 현재 페이지 활성 메뉴 강조
- 하위 경로에 대한 메뉴 활성화
- 모바일 메뉴 열기 및 닫기
- 모바일 메뉴 선택 후 자동 닫힘
- Sticky Header
- 웹 접근성 속성 적용

## 7. Data-Driven Navigation

메뉴를 개별적으로 하드코딩하지 않고 배열로 관리했다.

```tsx
const navigation = [
  { name: "홈", href: "/" },
  { name: "내 여행", href: "/trips" },
  { name: "즐겨찾기", href: "/favorites" },
  { name: "로그인", href: "/login" },
  { name: "회원가입", href: "/register" },
];
```

배열의 map 함수를 통해 메뉴를 렌더링한다.

```tsx
{navigation.map((item) => (
  <Link
    key={item.href}
    href={item.href}
  >
    {item.name}
  </Link>
))}
```

PC와 모바일 메뉴에서 동일한 배열을 사용함으로써 메뉴 정의의 중복을 줄였다.

향후 사용자 인증 상태에 따라 메뉴를 변경할 수 있도록 확장할 예정이다.

## 8. Next.js Link

Next.js 내부 페이지 이동에는 Link 컴포넌트를 사용했다.

```tsx
import Link from "next/link";

<Link href="/trips">
  내 여행
</Link>
```

일반적인 내부 페이지 이동에서 전체 HTML 문서를 새로 로드하는 대신 클라이언트 사이드 내비게이션을 활용할 수 있다.

### Comparison

| Feature | HTML a | Next.js Link |
|---|---|---|
| 기본 페이지 이동 | 가능 | 가능 |
| Next.js 클라이언트 사이드 라우팅 | 일반적으로 사용하지 않음 | 지원 |
| Next.js 공유 레이아웃 유지 | 전체 문서 이동 시 유지되지 않음 | 내부 라우팅에서 유지 가능 |
| Next.js Prefetch 지원 | 기본 기능 없음 | 지원 |

Prefetch의 실제 동작은 라우트 유형, 실행 환경 및 Next.js 설정에 따라 달라질 수 있다.

## 9. usePathname

현재 URL 경로를 확인하기 위해 usePathname Hook을 사용했다.

```tsx
import { usePathname } from "next/navigation";

const pathname = usePathname();
```

예를 들어 현재 URL이 다음과 같다면:

```text
http://localhost:3000/trips
```

pathname은 다음 값을 반환한다.

```text
/trips
```

현재 경로를 기준으로 메뉴의 활성 상태를 판단하도록 구현했다.

## 10. Active Navigation Logic

```tsx
function isActive(href: string) {
  if (href === "/") {
    return pathname === "/";
  }

  return (
    pathname === href ||
    pathname.startsWith(`${href}/`)
  );
}
```

### Active Route Examples

| Current Path | Menu href | Active |
|---|---|---|
| / | / | true |
| /trips | / | false |
| /trips | /trips | true |
| /trips/123 | /trips | true |
| /trips/123/schedules | /trips | true |
| /trips-new | /trips | false |
| /login | /trips | false |

홈 경로는 별도의 정확한 일치 조건을 사용했다.

하위 경로는 슬래시를 포함하여 비교함으로써 유사한 문자열을 가진 다른 경로가 잘못 활성화되는 문제를 방지했다.

여행 상세 및 일정 페이지는 향후 구현할 예정이며 현재 코드는 해당 하위 경로를 고려한 설계이다.

## 11. Dynamic Styling

현재 페이지의 메뉴에 서로 다른 Tailwind CSS 클래스를 적용했다.

```tsx
isActive(href)
  ? "bg-slate-800 text-blue-400"
  : "text-slate-300 hover:bg-slate-800 hover:text-white"
```

조건부 스타일링을 통해 사용자가 현재 위치한 페이지를 쉽게 확인할 수 있도록 구성했다.

회원가입 메뉴에는 별도의 강조 버튼 스타일을 적용했다.

## 12. React State Management

모바일 메뉴 상태는 React useState를 사용하여 관리했다.

```tsx
const [menuOpen, setMenuOpen] = useState(false);
```

| State | Meaning |
|---|---|
| false | 모바일 메뉴 닫힘 |
| true | 모바일 메뉴 열림 |

이전 상태를 기반으로 다음 상태를 설정하기 위해 함수형 업데이트를 사용했다.

```tsx
setMenuOpen((prev) => !prev);
```

모바일 메뉴 내부에서 페이지를 선택하면 메뉴를 닫도록 구성했다.

```tsx
onClick={() => setMenuOpen(false)}
```

현재 구현은 메뉴 링크를 직접 클릭하는 경우의 닫힘 처리를 제공한다.

브라우저 뒤로 가기, 외부 컴포넌트에서의 경로 변경, 화면 크기 전환 등에 따른 메뉴 상태 초기화는 필요에 따라 추가 개선할 수 있다.

## 13. Client Component Boundary

Navbar는 useState, usePathname 및 클릭 이벤트를 사용하므로 Client Component로 정의했다.

```tsx
"use client";
```

반면 Footer와 PagePlaceholder는 상태 관리 및 브라우저 이벤트 처리를 직접 구현하지 않으므로 Server Component로 유지했다.

| Component | Type | Reason |
|---|---|---|
| Navbar | Client | 경로 및 모바일 메뉴 상태 관리 |
| Footer | Server | 정적인 공통 UI |
| PagePlaceholder | Server | Props 기반 UI 출력 |
| HealthStatus | Client | API 요청 및 상태 관리 |
| RootLayout | Server | 공통 레이아웃 및 Metadata |
| Home | Server | 메인 페이지 구성 |

필요한 부분만 Client Component로 분리하여 불필요한 클라이언트 JavaScript 증가를 줄이는 구조를 선택했다.

Client Component 역시 초기 페이지 로딩 시 서버에서 미리 렌더링될 수 있다.

## 14. Responsive Design

Tailwind CSS의 반응형 클래스를 활용하여 PC와 모바일 화면을 지원했다.

### Desktop Navigation

```tsx
className="hidden items-center gap-2 md:flex"
```

### Mobile Navigation

```tsx
className="md:hidden"
```

Tailwind 기본 md 브레이크포인트는 48rem이며 일반적인 기본 설정에서는 768px에 해당한다.

| Screen Width | Desktop Menu | Mobile Menu Button |
|---|---|---|
| Below 768px | Hidden | Visible |
| 768px and above | Visible | Hidden |

모바일 우선 방식의 반응형 디자인을 활용하여 별도의 모바일 페이지를 만들지 않고 동일한 컴포넌트를 재사용했다.

## 15. Web Accessibility

웹 접근성을 개선하기 위해 의미 있는 HTML 요소와 ARIA 속성을 사용했다.

```tsx
<nav aria-label="주 메뉴">
```

```tsx
aria-expanded={menuOpen}
```

```tsx
aria-controls="mobile-menu"
```

```tsx
aria-current={
  isActive(item.href) ? "page" : undefined
}
```

| Attribute | Purpose |
|---|---|
| aria-label | 메뉴 및 버튼의 접근 가능한 이름 |
| aria-expanded | 메뉴 열림 및 닫힘 상태 |
| aria-controls | 버튼이 제어하는 요소 지정 |
| aria-current | 현재 페이지 또는 활성 메뉴 표시 |
| hidden | 닫힌 모바일 메뉴 숨김 |
| aria-hidden | 장식용 아이콘을 접근성 트리에서 제외 |

현재는 기본적인 접근성 속성을 적용한 단계이다.

스크린 리더 검증, 키보드 탐색 테스트 및 세부적인 접근성 개선은 이후 수행할 예정이다.

하위 경로에서 메뉴 그룹을 강조하는 경우에는 aria-current의 의미를 실제 현재 페이지와 구분하여 개선할 수 있다.

## 16. Sticky Header

```tsx
className="sticky top-0 z-50"
```

| Class | Purpose |
|---|---|
| sticky | 스크롤 시 지정된 위치에 고정되는 동작 |
| top-0 | 상단 기준 위치 설정 |
| z-50 | 다른 UI 요소와의 쌓임 순서 제어 |

페이지를 스크롤하더라도 주요 메뉴를 이용할 수 있도록 구성했다.

## 17. Footer Component

File: frontend/src/components/Footer.tsx

```tsx
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 sm:flex-row">
        <div>
          <Link
            href="/"
            className="text-lg font-bold text-slate-900"
          >
            Trip<span className="text-blue-600">CS</span>
          </Link>

          <p className="mt-1 text-sm text-slate-500">
            Your Travel Companion
          </p>
        </div>

        <div className="text-center text-sm text-slate-500 sm:text-right">
          <p>Built with FastAPI &amp; Next.js</p>

          <p className="mt-1">
            © 2026 TripCS
          </p>
        </div>
      </div>
    </footer>
  );
}
```

Footer를 별도의 공통 컴포넌트로 분리하여 모든 페이지에서 동일한 서비스 정보를 제공한다.

## 18. Root Layout

File: frontend/src/app/layout.tsx

```tsx
import type { Metadata } from "next";
import { Suspense } from "react";

import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "TripCS",
    template: "%s | TripCS",
  },
  description:
    "Plan your trips, organize schedules, and discover new places.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="flex min-h-screen flex-col bg-slate-50 text-slate-900 antialiased">
        <Suspense
          fallback={
            <header className="bg-slate-900 px-6 py-4 text-2xl font-bold text-white">
              TripCS
            </header>
          }
        >
          <Navbar />
        </Suspense>

        <main className="flex-1">
          {children}
        </main>

        <Footer />
      </body>
    </html>
  );
}
```

### Root Layout Responsibilities

- HTML 문서 구조 정의
- 문서 기본 언어 설정
- 공통 Metadata 설정
- 전역 CSS 적용
- Navbar 렌더링
- 현재 페이지 children 렌더링
- Footer 렌더링
- 공통 화면 높이 관리

## 19. React Children

Root Layout은 children을 통해 현재 페이지의 UI를 전달받는다.

```tsx
children: React.ReactNode
```

```tsx
<main className="flex-1">
  {children}
</main>
```

페이지가 변경되더라도 공통 Navbar와 Footer를 반복적으로 작성할 필요가 없다.

ReactNode는 JSX 요소뿐만 아니라 문자열, 숫자, null 등 React에서 렌더링할 수 있는 여러 종류의 값을 표현하는 타입이다.

## 20. Flex Layout

```tsx
<body className="flex min-h-screen flex-col">
```

```tsx
<main className="flex-1">
```

### Layout Structure

```text
Viewport
+-----------------------+
| Navbar                |
+-----------------------+
|                       |
| Main Content          |
| flex-1                |
|                       |
+-----------------------+
| Footer                |
+-----------------------+
```

main 영역이 남은 공간을 차지하도록 구성하여 콘텐츠가 적은 페이지에서도 Footer가 화면 하단에 위치할 수 있도록 했다.

콘텐츠가 화면 높이보다 길어지면 문서 전체가 자연스럽게 늘어난다.

## 21. React Suspense

```tsx
<Suspense fallback={<header>TripCS</header>}>
  <Navbar />
</Suspense>
```

Suspense는 하위 컴포넌트가 렌더링 과정에서 대기하는 경우 대체 UI를 제공할 수 있다.

Day35에서 활성화된 Cache Components 설정과 향후 동적 여행 상세 경로에서 usePathname을 사용하는 경우를 고려하여 Navbar에 Suspense Boundary를 적용했다.

Suspense가 모든 비동기 작업이나 모든 오류를 자동으로 처리하는 것은 아니다.

일반적인 이벤트 핸들러 내부의 fetch 요청 상태는 기존 useState 및 예외 처리 방식으로 관리한다.

## 22. Metadata Configuration

Root Layout에 공통 Metadata를 정의했다.

```tsx
export const metadata: Metadata = {
  title: {
    default: "TripCS",
    template: "%s | TripCS",
  },
  description:
    "Plan your trips, organize schedules, and discover new places.",
};
```

각 페이지에서는 개별 제목을 정의한다.

```tsx
export const metadata: Metadata = {
  title: "로그인",
};
```

### Expected Page Titles

| Route | Browser Title |
|---|---|
| / | TripCS |
| /login | 로그인 \| TripCS |
| /register | 회원가입 \| TripCS |
| /trips | 내 여행 \| TripCS |
| /favorites | 즐겨찾기 \| TripCS |

Metadata를 활용하여 브라우저 탭과 페이지 정보를 일관되게 관리한다.

## 23. Global CSS

File: frontend/src/app/globals.css

```css
@import "tailwindcss";

:root {
  --background: #f8fafc;
  --foreground: #0f172a;
}

body {
  background: var(--background);
  color: var(--foreground);
  font-family: Arial, Helvetica, sans-serif;
}

button:not(:disabled) {
  cursor: pointer;
}

button:disabled {
  cursor: not-allowed;
}
```

### Design Decisions

- 라이트 테마를 기본 디자인으로 선택
- 공통 배경 및 글자 색상 정의
- 시스템 폰트 사용
- 버튼 상태에 따른 커서 스타일 적용
- 외부 웹폰트 다운로드에 대한 빌드 의존성 감소

다크 모드 및 별도의 디자인 시스템은 향후 필요에 따라 추가할 예정이다.

## 24. Main Page Refactoring

File: frontend/src/app/page.tsx

```tsx
import Link from "next/link";
import HealthStatus from "@/components/HealthStatus";

const features = [
  {
    title: "내 여행",
    description: "여행을 만들고 일정을 관리하세요.",
    icon: "✈️",
    href: "/trips",
  },
  {
    title: "즐겨찾기",
    description: "가보고 싶은 장소를 저장하세요.",
    icon: "📍",
    href: "/favorites",
  },
];

export default function Home() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-16 sm:py-20">
      <section className="text-center">
        <span className="inline-block rounded-full bg-blue-100 px-4 py-2 text-sm font-medium text-blue-700">
          Your Travel Companion
        </span>

        <h1 className="mt-6 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
          Plan your next trip.
        </h1>

        <p className="mx-auto mt-5 max-w-xl leading-relaxed text-slate-500">
          여행을 계획하고 일정을 관리하며 새로운 장소를 발견하세요.
          TripCS와 함께 다음 여행을 시작해 보세요.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/trips"
            className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700"
          >
            여행 시작하기
          </Link>

          <Link
            href="/login"
            className="rounded-lg border border-slate-300 bg-white px-6 py-3 font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            로그인
          </Link>
        </div>
      </section>

      <section className="mx-auto mt-14 grid max-w-3xl gap-4 sm:grid-cols-2">
        {features.map((feature) => (
          <Link
            key={feature.href}
            href={feature.href}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
          >
            <span className="text-3xl" aria-hidden="true">
              {feature.icon}
            </span>

            <h2 className="mt-4 text-xl font-bold text-slate-900">
              {feature.title}
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              {feature.description}
            </p>

            <span className="mt-4 inline-block text-sm font-semibold text-blue-600">
              바로가기 →
            </span>
          </Link>
        ))}
      </section>

      <section className="mt-14 flex justify-center">
        <HealthStatus />
      </section>
    </div>
  );
}
```

### Main Page Improvements

- 기존 Header 및 Footer 중복 제거
- 여행 시작 버튼 추가
- 로그인 바로가기 추가
- 여행 관리 기능 카드 추가
- 즐겨찾기 기능 카드 추가
- 데이터 배열 기반 기능 카드 렌더링
- 반응형 Grid Layout
- 기존 HealthStatus 컴포넌트 유지

## 25. Component Reusability

로그인, 회원가입, 내 여행 및 즐겨찾기 페이지의 기본 UI를 하나의 컴포넌트로 관리하도록 구성했다.

File: frontend/src/components/PagePlaceholder.tsx

```tsx
import Link from "next/link";

interface PagePlaceholderProps {
  title: string;
  description: string;
  icon: string;
  developmentDay: number;
}

export default function PagePlaceholder({
  title,
  description,
  icon,
  developmentDay,
}: PagePlaceholderProps) {
  return (
    <section className="mx-auto max-w-3xl px-6 py-20">
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <span className="text-5xl" aria-hidden="true">
          {icon}
        </span>

        <h1 className="mt-6 text-3xl font-bold text-slate-900">
          {title}
        </h1>

        <p className="mt-4 text-slate-500">
          {description}
        </p>

        <div className="mt-6 inline-block rounded-full bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700">
          Day{developmentDay} 구현 예정
        </div>

        <div className="mt-8">
          <Link
            href="/"
            className="inline-block rounded-lg bg-slate-900 px-6 py-3 font-semibold text-white hover:bg-slate-700"
          >
            홈으로 돌아가기
          </Link>
        </div>
      </div>
    </section>
  );
}
```

공통 컴포넌트에 서로 다른 Props를 전달하여 페이지별 UI를 구성했다.

## 26. React Props

```tsx
interface PagePlaceholderProps {
  title: string;
  description: string;
  icon: string;
  developmentDay: number;
}
```

Props는 부모 컴포넌트가 자식 컴포넌트에 전달하는 입력 데이터이다.

TypeScript interface를 활용하여 컴포넌트의 입력 구조를 명시했다.

### Props vs State

| Feature | Props | State |
|---|---|---|
| Data Source | 부모 컴포넌트 | 컴포넌트 내부 |
| Modification | 읽기 전용으로 취급 | 상태 변경 함수 사용 |
| Purpose | 컴포넌트에 입력 전달 | 동적인 UI 상태 관리 |
| Example | title, description | menuOpen, loading |

## 27. Login Page

File: frontend/src/app/login/page.tsx

```tsx
import type { Metadata } from "next";
import PagePlaceholder from "@/components/PagePlaceholder";

export const metadata: Metadata = {
  title: "로그인",
};

export default function LoginPage() {
  return (
    <PagePlaceholder
      title="로그인"
      description="TripCS 계정으로 로그인하세요."
      icon="🔐"
      developmentDay={37}
    />
  );
}
```

Route:

```text
/login
```

현재는 로그인 페이지의 기본 UI만 구현했다.

실제 로그인 Form 및 FastAPI 인증 API 연동은 Day37에서 진행한다.

## 28. Register Page

File: frontend/src/app/register/page.tsx

```tsx
import type { Metadata } from "next";
import PagePlaceholder from "@/components/PagePlaceholder";

export const metadata: Metadata = {
  title: "회원가입",
};

export default function RegisterPage() {
  return (
    <PagePlaceholder
      title="회원가입"
      description="새로운 TripCS 계정을 만들어 보세요."
      icon="👤"
      developmentDay={37}
    />
  );
}
```

Route:

```text
/register
```

회원가입 입력 Form과 API 연동은 Day37에서 구현할 예정이다.

## 29. Trips Page

File: frontend/src/app/trips/page.tsx

```tsx
import type { Metadata } from "next";
import PagePlaceholder from "@/components/PagePlaceholder";

export const metadata: Metadata = {
  title: "내 여행",
};

export default function TripsPage() {
  return (
    <PagePlaceholder
      title="내 여행"
      description="나의 여행 계획과 일정을 관리하세요."
      icon="✈️"
      developmentDay={39}
    />
  );
}
```

Route:

```text
/trips
```

향후 JWT 인증을 활용하여 사용자별 여행 목록 및 상세 정보를 표시할 예정이다.

## 30. Favorites Page

File: frontend/src/app/favorites/page.tsx

```tsx
import type { Metadata } from "next";
import PagePlaceholder from "@/components/PagePlaceholder";

export const metadata: Metadata = {
  title: "즐겨찾기",
};

export default function FavoritesPage() {
  return (
    <PagePlaceholder
      title="즐겨찾기"
      description="저장한 여행 장소를 한곳에서 관리하세요."
      icon="❤️"
      developmentDay={43}
    />
  );
}
```

Route:

```text
/favorites
```

즐겨찾기 API 연동 및 장소 목록 렌더링은 이후 구현할 예정이다.

## 31. App Router Configuration

Next.js App Router의 파일 시스템 기반 라우팅을 활용했다.

| URL | File | Responsibility |
|---|---|---|
| / | app/page.tsx | 메인 페이지 |
| /login | app/login/page.tsx | 로그인 |
| /register | app/register/page.tsx | 회원가입 |
| /trips | app/trips/page.tsx | 여행 관리 |
| /favorites | app/favorites/page.tsx | 즐겨찾기 |
| Unmatched Route | app/not-found.tsx | 오류 안내 |

기존 FastAPI는 Router를 사용하여 REST API 경로를 관리하고 Next.js는 파일 시스템을 기반으로 프론트엔드 페이지 경로를 관리한다.

두 라우팅 시스템은 서로 다른 역할을 담당한다.

## 32. Custom 404 Page

File: frontend/src/app/not-found.tsx

```tsx
import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto max-w-3xl px-6 py-24 text-center">
      <p className="text-7xl font-bold text-blue-600 sm:text-9xl">
        404
      </p>

      <h1 className="mt-6 text-3xl font-bold text-slate-900">
        페이지를 찾을 수 없습니다.
      </h1>

      <p className="mt-4 text-slate-500">
        요청하신 페이지가 존재하지 않거나 이동되었을 수 있습니다.
      </p>

      <Link
        href="/"
        className="mt-8 inline-block rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700"
      >
        홈으로 돌아가기
      </Link>
    </section>
  );
}
```

### Features

- 존재하지 않는 페이지에 대한 안내
- 서비스 디자인과 일관된 오류 화면
- 홈 페이지 복귀 기능
- 공통 레이아웃 활용

404 UI가 표시되더라도 스트리밍 렌더링 상황에 따라 실제 HTTP 상태 코드가 달라질 수 있으므로 상태 코드 검증을 별도로 수행한다.

## 33. Backend Integration Compatibility

Day35에서 구현한 다음 파일을 그대로 유지했다.

```text
components/HealthStatus.tsx
lib/api.ts
types/health.ts
```

메인 페이지에서 기존 HealthStatus 컴포넌트를 재사용했다.

```tsx
<HealthStatus />
```

따라서 기존 환경변수 기반 API 주소 관리와 백엔드 Readiness 확인 기능을 유지하는 구조이다.

### Architecture

```text
Browser
    |
Next.js
    |
    +-- Root Layout
    +-- Navbar
    +-- Page Components
    +-- Footer
    |
HealthStatus
    |
Common API Client
    |
FastAPI
    |
PostgreSQL / Redis
```

기존 백엔드 코드를 변경하지 않고 프론트엔드 UI 구조를 확장했다.

Day36 변경 이후 HealthStatus의 실제 API 응답 재검증은 별도로 확인한다.

## 34. Development UI Verification

다음 페이지의 화면이 정상적으로 표시되는 것을 확인했다.

| Route | UI Result |
|---|---|
| / | PASSED |
| /login | PASSED |
| /register | PASSED |
| /trips | PASSED |
| /favorites | PASSED |
| /invalid-page | PASSED |

화면 렌더링 검증은 개발 환경에서 확인한 결과를 기준으로 기록했다.

개별 테스트 로그 및 상세 브라우저 검사 결과는 별도로 기록하지 않았다.

## 35. HTTP Routing Verification

Windows PowerShell에서 각 페이지의 HTTP 응답 상태를 확인한다.

```powershell
$paths = @(
    "/",
    "/login",
    "/register",
    "/trips",
    "/favorites",
    "/invalid-page"
)

foreach ($path in $paths) {
    $status = curl.exe -s -o NUL -w "%{http_code}" "http://localhost:3000$path"
    Write-Host "$path -> $status"
}
```

### Expected Result

```text
/ -> 200
/login -> 200
/register -> 200
/trips -> 200
/favorites -> 200
/invalid-page -> 404
```

실제 HTTP 상태 코드 결과는 별도 검증이 필요하다.

## 36. Responsive UI Verification

브라우저 개발자 도구를 활용하여 모바일 환경을 테스트한다.

```text
F12
Ctrl + Shift + M
```

### Verification Checklist

- PC Navbar 메뉴 표시
- 모바일 메뉴 버튼 표시
- 모바일 메뉴 열기 및 닫기
- 메뉴 선택 후 페이지 이동
- 메뉴 선택 후 자동 닫힘
- 활성 메뉴 스타일 변경
- 공통 Footer 표시
- 가로 스크롤 및 UI 깨짐 확인

PC 및 모바일에 대응하는 반응형 구조를 구현했으며 세부 화면 크기별 테스트 결과는 별도로 기록할 예정이다.

## 37. Frontend Quality Check

### ESLint

```powershell
npm.cmd run lint
```

### Next.js Type Generation

```powershell
npx.cmd --no-install next typegen
```

### TypeScript Check

```powershell
npx.cmd --no-install tsc --noEmit
```

### Production Build

```powershell
npm.cmd run build
```

각 검사를 통해 코드 규칙, TypeScript 타입 오류 및 배포용 빌드 오류를 확인한다.

실제 검사 성공 여부는 최종 실행 결과를 기준으로 기록한다.

## 38. Production Environment Test

```powershell
npm.cmd run start -- --hostname 127.0.0.1
```

Production Build가 완료된 상태에서 실행한다.

### Development vs Production

| Feature | npm run dev | npm run start |
|---|---|---|
| Purpose | 개발 | 운영용 실행 |
| Pre-build Required | No | Yes |
| Hot Reload | Yes | No |
| Optimized Build | No | Yes |
| Development Debugging | Yes | Limited |

개발 모드뿐만 아니라 실제 배포용 빌드 결과물에서도 라우팅 및 UI가 정상적으로 동작하는지 확인한다.

## 39. Frontend CI Architecture

Day35에서 설계한 프론트엔드 전용 GitHub Actions 워크플로를 활용할 예정이다.

```text
GitHub Push
    |
    +-- Backend CI/CD
    |     |
    |     +-- pytest
    |     +-- Docker Build
    |     +-- Trivy Scan
    |     +-- GHCR Publish
    |     +-- EC2 Auto Deploy
    |
    +-- Frontend CI
          |
          +-- Checkout
          +-- Setup Node.js
          +-- npm ci
          +-- ESLint
          +-- Next.js Type Generation
          +-- TypeScript Check
          +-- Production Build
```

프론트엔드 및 백엔드 빌드 환경을 독립적으로 관리한다.

Day35에서 발생한 CI 파일 누락 문제의 해결 여부를 확인한 후 GitHub에 업로드한다.

## 40. Git Version Control

Day36부터 구현 코드와 학습 문서를 함께 관리하는 방식을 적용한다.

```text
Feature Implementation
        |
Local Verification
        |
README Documentation
        |
Git Commit & Push
        |
GitHub Actions Verification
        |
Review & Quiz
```

### Planned Commit

```powershell
git commit -m "Day36: Implement shared layout navigation and page routing"
```

구현 코드, 관련 설정 및 README를 함께 커밋하여 개발 내용과 문서 이력을 일관되게 관리한다.

단, 이전 Day35 변경 사항이 아직 커밋되지 않았다면 해당 변경 사항도 포함되는지 확인하고 커밋 메시지에 반영한다.

## 41. Final Verification

| Test | Result |
|---|---|
| Common Navbar | IMPLEMENTED |
| Common Footer | IMPLEMENTED |
| Root Layout | IMPLEMENTED |
| Next.js Link | IMPLEMENTED |
| usePathname Active Menu | IMPLEMENTED |
| Mobile Navigation | IMPLEMENTED |
| Responsive Layout | IMPLEMENTED |
| React Props | IMPLEMENTED |
| PagePlaceholder Reusability | IMPLEMENTED |
| Page Metadata | IMPLEMENTED |
| Suspense Boundary | IMPLEMENTED |
| Global CSS | IMPLEMENTED |
| Home Page | PASSED |
| Login Page UI | PASSED |
| Register Page UI | PASSED |
| Trips Page UI | PASSED |
| Favorites Page UI | PASSED |
| Custom 404 UI | PASSED |
| HTTP Status Codes | Pending Verification |
| ESLint | Pending Verification |
| TypeScript Check | Pending Verification |
| Production Build | Pending Verification |
| Production Runtime | Pending Verification |
| GitHub Push | Pending Verification |
| GitHub Actions | Pending Verification |

화면 검증 결과는 개발 환경에서 확인한 내용을 반영했다.

아직 실행 결과가 확인되지 않은 검증 항목은 완료로 기록하지 않았다.

## 42. Limitations & Future Improvements

- 실제 로그인 Form 구현
- 회원가입 Form 구현
- FastAPI 인증 API 연동
- JWT 기반 로그인 상태 관리
- 인증 상태에 따른 Navbar 메뉴 변경
- 비로그인 사용자 접근 제어
- 여행 목록 및 상세 페이지 구현
- 여행 CRUD UI 구현
- 즐겨찾기 API 연동
- 모바일 메뉴 상태 초기화 개선
- 키보드 탐색 및 스크린 리더 테스트
- 다크 모드 지원
- 프론트엔드 자동화 테스트
- Error Boundary 및 Loading UI 구현
- 프론트엔드 Production Deployment

현재 로그인, 회원가입, 여행 및 즐겨찾기 페이지는 기본 UI 구조이며 실제 서비스 기능을 제공하지 않는다.

프론트엔드 페이지를 숨기는 것만으로 백엔드 API 접근 권한이 보장되지 않으므로 이후 인증 및 인가 검증을 연동해야 한다.

## 43. What I Learned

Day36에서는 기존 단일 페이지 프론트엔드를 여러 페이지로 구성된 웹 애플리케이션 구조로 확장했다.

Next.js Root Layout을 활용하여 Navbar와 Footer를 공통 컴포넌트로 관리하고 페이지 간 UI 일관성을 유지했다.

Next.js Link와 usePathname을 활용하여 클라이언트 사이드 페이지 이동 및 현재 메뉴 활성화 기능을 구현했다.

React useState를 통해 모바일 메뉴의 상태를 관리하고 Tailwind CSS의 반응형 클래스를 적용했다.

TypeScript interface와 React Props를 활용하여 여러 페이지에서 재사용할 수 있는 PagePlaceholder 컴포넌트를 구현했다.

페이지별 Metadata와 사용자 정의 404 화면을 구성하여 웹 애플리케이션의 기본 사용자 경험을 개선했다.

기존 Day35 API Client와 HealthStatus를 재사용하면서 백엔드 코드를 변경하지 않고 프론트엔드 구조를 확장할 수 있었다.

# Day 37 — Login & Register API Integration

## 1. 학습 목표

- React Form 및 Controlled Component 이해
- TypeScript 인증 요청·응답 타입 정의
- FastAPI 회원가입 및 로그인 API 연동
- 이메일 인증 기능 연동
- 공통 API Client 개선
- 입력값 검증 및 HTTP 오류 처리
- Loading 상태 관리 및 중복 제출 방지
- Docker 포트 충돌 및 CORS 오류 해결
- JWT 발급 확인

## 2. 개발 환경

| 구분 | 기술 및 환경 |
|---|---|
| OS | Windows |
| Terminal | PowerShell |
| Frontend | Next.js, React, TypeScript, Tailwind CSS |
| Backend | FastAPI, Uvicorn |
| Database | PostgreSQL 18 |
| Cache | Redis 7 |
| Container | Docker Desktop, Docker Compose |
| Authentication | JWT, SMTP 이메일 인증 |

## 3. 인증 API 명세

FastAPI의 OpenAPI 명세를 분석하여 기존 백엔드의 API Contract에 맞춰 프론트엔드를 구현하였다.

| Method | Endpoint | 기능 |
|---|---|---|
| POST | `/users` | 회원가입 |
| POST | `/auth/verify-email` | 이메일 인증 |
| POST | `/auth/login` | 로그인 및 JWT 발급 |

모든 인증 요청은 `application/json` 형식을 사용한다.

### 인증 흐름

```text
회원가입
    ↓
POST /users
    ↓
이메일 인증
    ↓
POST /auth/verify-email
    ↓
로그인 페이지 이동
    ↓
POST /auth/login
    ↓
JWT 발급
```

## 4. 프로젝트 구조

```text
frontend/
└── src/
    ├── app/
    │   ├── login/
    │   │   └── page.tsx
    │   └── register/
    │       └── page.tsx
    ├── components/
    │   ├── LoginForm.tsx
    │   └── RegisterForm.tsx
    ├── lib/
    │   ├── api.ts
    │   └── auth.ts
    └── types/
        └── auth.ts
```

페이지, UI 컴포넌트, API 호출 로직, 타입 정의를 분리하여 유지보수성과 재사용성을 높였다.

## 5. 주요 구현 내용

### 5-1. TypeScript 인증 타입 정의

인증 API의 요청 및 응답 구조를 interface로 정의하였다.

```typescript
export interface LoginRequest {
  email: string;
  password: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}
```

추가 정의 타입:

- RegisterRequest
- UserResponse
- VerifyEmailRequest

TypeScript의 interface를 활용하여 컴파일 단계에서 타입 오류를 방지하였다.

단, TypeScript 타입은 런타임 데이터 검증을 보장하지 않는다.

### 5-2. 공통 API Client 개선

기존 `api.ts`에 인증 API에서 발생하는 오류를 처리할 수 있도록 기능을 추가하였다.

- Generic 기반 응답 타입 관리
- API Base URL 환경변수 관리
- HTTP 상태 코드 확인
- FastAPI detail 메시지 추출
- Pydantic Validation Error 처리
- ApiError 클래스 구현
- 10초 요청 Timeout
- 기존 Health Check API 유지

```typescript
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}
```

공통 오류 처리 로직을 분리하여 향후 여행 CRUD 및 즐겨찾기 API에서도 재사용할 수 있도록 구성하였다.

### 5-3. 인증 API 함수 구현

`lib/auth.ts`에서 인증 관련 API 호출을 관리하였다.

```typescript
export function login(
  data: LoginRequest,
): Promise<TokenResponse> {
  return apiFetch<TokenResponse>("/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
}
```

| 함수 | 역할 |
|---|---|
| register() | 회원가입 요청 |
| verifyEmail() | 이메일 인증 요청 |
| login() | 로그인 및 JWT 발급 요청 |
| apiFetch() | 공통 HTTP 통신 |

### 5-4. 로그인 화면 구현

`LoginForm.tsx`를 Client Component로 구현하였다.

- 이메일 및 비밀번호 입력
- Controlled Component 적용
- 비밀번호 보기 및 숨기기
- 필수 입력값 검증
- 로그인 API 호출
- Loading 상태 관리
- 중복 제출 방지
- HTTP 401 및 429 오류 처리
- 로그인 성공 메시지 출력
- JWT 응답 확인

### 5-5. 회원가입 화면 구현

`RegisterForm.tsx`에서 회원가입과 이메일 인증을 단계별로 처리하도록 구현하였다.

- 이메일 및 비밀번호 입력
- 비밀번호 최소 8자 검증
- 비밀번호 확인 및 일치 여부 검사
- 중복 이메일 오류 처리
- 회원가입 API 연동
- 이메일 인증 코드 입력
- 이메일 인증 API 연동
- 인증 성공 후 로그인 페이지 이동

```typescript
const [step, setStep] = useState<
  "register" | "verify"
>("register");
```

Union Type을 활용하여 회원가입 화면과 이메일 인증 화면의 상태를 관리하였다.

### 5-6. Server Component와 Client Component 분리

```text
layout.tsx
    ↓
login/page.tsx
    ↓
LoginForm.tsx
    ↓
FastAPI Authentication API
```

페이지와 Metadata는 Server Component로 유지하고, 사용자 입력 및 이벤트 처리가 필요한 Form만 Client Component로 분리하였다.

## 6. 핵심 학습 개념

### Controlled Component

React State와 입력창의 값을 연결하여 사용자 입력을 관리하는 방식이다.

```typescript
const [email, setEmail] = useState("");
```

```tsx
<input
  value={email}
  onChange={(event) =>
    setEmail(event.target.value)
  }
/>
```

### preventDefault()

HTML Form의 기본 제출 동작을 방지하여 페이지 새로고침 없이 JavaScript로 API 요청을 처리한다.

```typescript
event.preventDefault();
```

### 비동기 요청 상태 관리

```typescript
try {
  setLoading(true);
  await login(data);
} catch (err) {
  // Error Handling
} finally {
  setLoading(false);
}
```

finally를 사용하여 요청 성공 여부와 관계없이 Loading 상태를 초기화한다.

### router.push() vs router.replace()

| 구분 | push() | replace() |
|---|---|---|
| 페이지 이동 | O | O |
| 방문 기록 추가 | O | X |
| 현재 방문 기록 교체 | X | O |

이메일 인증 완료 후 기존 인증 화면으로 바로 돌아오는 것을 줄이기 위해 `router.replace()`를 사용하였다.

## 7. Troubleshooting

### 7-1. Import / Export 오류

**문제**

```text
Export register doesn't exist in target module
```

**원인**

RegisterForm에서 register 함수를 import하였으나 `lib/auth.ts`에 해당 함수의 export가 누락되어 있었다.

**해결**

register 함수를 추가하고 named export를 적용하였다.

**배운 점**

모듈의 import/export 오류와 실제 HTTP 통신 오류를 구분해야 한다.

### 7-2. CORS Preflight 오류

**문제**

```text
HTTP/1.1 405 Method Not Allowed
```

브라우저에서 회원가입 API 호출 시 CORS 오류가 발생하였다.

**원인 분석**

- OPTIONS Preflight 요청 실패
- 실행 중인 Docker API와 로컬 소스 코드의 차이 가능성
- CORSMiddleware 적용 여부 확인 필요

**해결 과정**

- CORS 허용 Origin 설정 확인
- CORSMiddleware 등록 여부 점검
- Docker API 컨테이너의 포트 점유 확인
- 로컬 Uvicorn 실행 환경으로 전환
- 실제 회원가입 API 응답 수신 확인

**배운 점**

CORS 오류는 단순한 프론트엔드 문제가 아니며, 실제 실행 중인 백엔드와 Middleware 설정까지 확인해야 한다.

### 7-3. Docker 포트 충돌

**문제**

```text
[WinError 10013]
```

로컬 Uvicorn 실행 시 8000번 포트 바인딩에 실패하였다.

**원인**

기존 Docker API 컨테이너가 8000번 포트를 사용하고 있었다.

**확인 명령어**

```powershell
netstat -ano | findstr :8000

docker compose ps
```

**해결**

```powershell
docker compose stop api
```

PostgreSQL과 Redis는 Docker에서 유지하고 FastAPI는 로컬 Uvicorn으로 실행하는 개발 환경으로 전환하였다.

### 7-4. Redis 포트 매핑

**문제**

Docker 내부 Redis의 포트가 호스트에 공개되어 있지 않아 로컬 FastAPI에서 접근할 수 없는 구조였다.

**해결 방법**

로컬 개발용 Redis 서비스에 포트 매핑을 설정하였다.

```yaml
ports:
  - "127.0.0.1:6379:6379"
```

```env
REDIS_URL=redis://127.0.0.1:6379/0
```

보안을 위해 Redis 포트는 localhost에만 바인딩하도록 구성하였다.

### 7-5. Docker Compose YAML 오류

**문제**

```text
additional properties 'ports' not allowed
```

**원인 분석**

ports 속성이 Redis 서비스 내부가 아닌 잘못된 YAML 계층에 위치한 것으로 추정하였다.

**해결 방법**

```yaml
services:
  redis:
    image: redis:7-alpine
    ports:
      - "127.0.0.1:6379:6379"
```

Compose 설정 검증 명령어:

```powershell
docker compose config --quiet
```

**배운 점**

YAML은 들여쓰기에 따라 계층 구조가 결정되므로 속성의 위치가 중요하다.

### 7-6. 중복 이메일 및 비밀번호 분실

**문제**

```text
Email already registered
```

기존 이메일로 회원가입을 시도하여 중복 이메일 오류가 발생하였다.

기존 계정의 비밀번호도 기억하지 못하는 상황이었다.

**해결 방향**

Gmail의 Plus Addressing을 활용하여 별도의 테스트 계정을 생성하는 방법을 사용하였다.

기존 사용자 데이터나 DB를 삭제하지 않고 인증 기능을 테스트할 수 있도록 하였다.

**배운 점**

해싱된 비밀번호는 원문으로 복구할 수 없으며, 실제 서비스에서는 안전한 비밀번호 재설정 기능이 필요하다.

## 8. 로컬 개발 환경 구성

```text
Next.js
localhost:3000
        |
        | HTTP / JSON / CORS
        v
FastAPI (Local Uvicorn)
127.0.0.1:8000
        |
        v
Docker Desktop
├── PostgreSQL : 5433 → 5432
└── Redis      : 6379 → 6379
```

로컬 개발 시 FastAPI의 Hot Reload를 활용하여 백엔드 코드 수정마다 Docker 이미지를 다시 빌드해야 하는 불편함을 줄였다.

## 9. 실행 명령어

### Docker

```powershell
cd D:\coding\trip_planner

docker compose up -d db redis

docker compose ps
```

### Backend

```powershell
cd D:\coding\trip_planner

.\venv\Scripts\Activate.ps1

python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```

### Frontend

```powershell
cd D:\coding\trip_planner\frontend

npm.cmd run dev -- --hostname 127.0.0.1
```

## 10. 테스트 및 검증

| 테스트 항목 | 결과 |
|---|---|
| 로그인 화면 구현 | 완료 |
| 회원가입 화면 구현 | 완료 |
| 이메일 인증 UI 구현 | 완료 |
| Import / Export 오류 해결 | 완료 |
| Docker 포트 충돌 원인 확인 | 완료 |
| CORS 통신 오류 해결 | 완료 |
| 회원가입 API 응답 확인 | 성공 |
| 중복 이메일 오류 처리 | 성공 |
| 로그인 API 연동 | 성공 |
| JWT 발급 확인 | 성공 |
| 이메일 수신 및 인증 개별 검증 | 추가 확인 |
| ESLint | 결과 확인 필요 |
| TypeScript | 결과 확인 필요 |
| Production Build | 결과 확인 필요 |
| GitHub Actions | 결과 확인 필요 |

### 코드 품질 검증 명령어

```powershell
npm.cmd run lint

npx.cmd --no-install next typegen

npx.cmd --no-install tsc --noEmit

npm.cmd run build
```

## 11. 보안 고려 사항

- JWT를 콘솔에 출력하지 않도록 구현
- 비밀번호 및 인증 코드 노출 방지
- CORS Wildcard 사용 지양
- Redis 포트 localhost 바인딩
- SMTP 및 DB 인증 정보 환경변수 관리
- 프론트엔드 입력값 검증과 백엔드 검증의 역할 구분
- 기존 사용자 데이터 및 DB 볼륨 유지

## 12. 오늘 배운 점

오늘은 Next.js와 FastAPI를 연결하여 실제 인증 기능을 구현하였다.

단순한 UI 구현을 넘어 OpenAPI 명세 분석, TypeScript 타입 정의, 공통 API Client, 비동기 상태 관리 및 HTTP 오류 처리까지 경험하였다.

특히 Docker 포트 충돌과 CORS 오류를 해결하면서 코드 자체뿐만 아니라 실행 환경, 네트워크, 컨테이너 상태까지 확인해야 한다는 점을 배웠다.

또한 기존 백엔드 기능을 재사용하고 API Contract를 준수하는 것이 풀스택 개발에서 중요하다는 것을 이해하였다.

## 13. 향후 개선 사항

- JWT 저장 방식 및 보안 정책 결정
- 로그인 상태 유지
- Authorization Header 자동 적용
- 인증 사용자 정보 조회
- 로그아웃 기능
- Protected Route 구현
- 이메일 인증 재발송 및 인증 재개
- 비밀번호 재설정 기능
- API 응답 런타임 검증
- 204 No Content 응답 처리
- 로컬 및 운영 Compose 설정 분리 검토

## 14. Next Step

### Day 38 — JWT Authentication & Auth State Management

- JWT 인증 상태 관리
- 로그인 상태 유지
- Bearer Token 활용
- 인증 사용자 정보 조회
- Navbar 인증 상태 연동
- 로그아웃
- Protected Route

---

**Project:** TripCS (trip_planner)

**Day:** 37 / 60

**Roadmap Progress:** 61.7% (Day37 완료 기준)

**Topic:** Frontend Authentication API Integration

## Day 38 — JWT Authentication & Protected Routes

### 1. 학습 목표

- JWT 기반 프론트엔드 인증 시스템 구현
- 로그인 상태의 전역 관리 및 유지
- 인증 API 요청 시 Bearer Token 자동 전달
- 사용자 인증 상태에 따른 Navbar 동적 렌더링
- Protected Route를 통한 페이지 접근 제한
- JWT 만료 및 공통 401 오류 처리
- 비동기 인증 요청의 Race Condition 방지

### 2. 주요 구현 기능

| 기능 | 구현 내용 |
|---|---|
| Token Management | localStorage 기반 JWT 저장, 조회 및 삭제 |
| API Client | 인증 요청에 Authorization Header 자동 추가 |
| Current User API | GET /users/me 연동 |
| AuthProvider | React Context 기반 전역 인증 상태 관리 |
| Persistent Authentication | 새로고침 이후 로그인 상태 복원 |
| Dynamic Navbar | 인증 여부에 따른 메뉴 및 사용자 정보 표시 |
| Logout | JWT 삭제 및 인증 상태 초기화 |
| Protected Route | 비로그인 사용자의 보호 페이지 접근 제한 |
| Nested Layout | 하위 라우트에 공통 인증 정책 적용 |
| Global 401 Handling | 인증 API의 401 응답에 대한 공통 처리 |
| Auth Event | API Client와 AuthProvider 간 이벤트 기반 통신 |
| Race Condition | 요청 토큰 비교 및 인증 버전 관리를 통한 이전 응답 무효화 |

### 3. 인증 시스템 아키텍처

```text
Next.js Frontend
│
├── LoginForm
│   └── AuthProvider.signIn()
│       ├── POST /auth/login
│       ├── Save JWT to localStorage
│       └── GET /users/me
│
├── AuthProvider
│   ├── user
│   ├── isLoading
│   ├── isAuthenticated
│   ├── authError
│   ├── signIn()
│   └── logout()
│
├── Navbar
│   └── Dynamic Authentication UI
│
├── ProtectedRoute
│   ├── /trips
│   └── /favorites
│
└── API Client
    ├── Authorization: Bearer JWT
    ├── HTTP Error Handling
    └── Auth Expired Event
            │
            ▼
FastAPI Backend
├── JWT Authentication
├── Current User Dependency
├── PostgreSQL
└── Redis
```

### 4. 주요 파일 구조

```text
frontend/src/
├── app/
│   ├── layout.tsx
│   ├── trips/
│   │   ├── layout.tsx
│   │   └── page.tsx
│   └── favorites/
│       ├── layout.tsx
│       └── page.tsx
├── components/
│   ├── LoginForm.tsx
│   ├── Navbar.tsx
│   └── ProtectedRoute.tsx
├── contexts/
│   └── AuthContext.tsx
└── lib/
    ├── api.ts
    ├── auth.ts
    ├── token.ts
    └── auth-events.ts
```

### 5. JWT Token Management

JWT 저장 및 조회 로직을 별도의 모듈로 분리하였다.

```typescript
getAccessToken();
setAccessToken(token);
removeAccessToken();
```

- 인증 토큰 관리 책임 분리
- 중복 코드 제거
- 브라우저 환경 확인을 통한 서버 렌더링 오류 방지
- 향후 토큰 저장 방식 변경에 대한 유지보수성 확보

### 6. Authorization Header

공통 API Client에 requiresAuth 옵션을 추가하였다.

```typescript
headers.set(
  "Authorization",
  `Bearer ${requestToken}`,
);
```

인증이 필요한 요청에만 JWT를 포함하도록 구현하여 각 컴포넌트에서 인증 헤더를 반복적으로 작성할 필요가 없도록 개선하였다.

### 7. Current User API

FastAPI의 기존 사용자 정보 조회 API를 연동하였다.

```http
GET /users/me
Authorization: Bearer <access_token>
```

백엔드에서 JWT의 서명과 만료 여부를 검증하고 현재 사용자 정보를 반환한다.

프론트엔드는 서버의 사용자 조회 결과를 기반으로 인증 상태를 관리한다.

### 8. React Context 기반 인증 상태 관리

AuthProvider와 useAuth Custom Hook을 구현하였다.

```typescript
const {
  user,
  isLoading,
  isAuthenticated,
  authError,
  signIn,
  logout,
} = useAuth();
```

이를 통해 Navbar, LoginForm, ProtectedRoute 등 여러 컴포넌트에서 동일한 인증 상태를 공유할 수 있도록 구성하였다.

### 9. Persistent Authentication

페이지 새로고침 시 React의 메모리 상태가 초기화되는 문제를 해결하였다.

```text
Page Reload
    ↓
AuthProvider Initialization
    ↓
Read JWT from localStorage
    ↓
GET /users/me
    ↓
Validate JWT
    ↓
Restore User State
```

토큰의 존재 여부만으로 로그인 상태를 결정하지 않고 백엔드의 검증 결과를 기반으로 사용자 인증 상태를 복원하였다.

### 10. Dynamic Navbar

사용자의 인증 상태에 따라 Navbar 메뉴를 동적으로 변경하였다.

| 비로그인 사용자 | 로그인 사용자 |
|---|---|
| 홈 | 홈 |
| 로그인 | 내 여행 |
| 회원가입 | 즐겨찾기 |
| - | 사용자 이메일 |
| - | 로그아웃 |

인증 상태 확인 중에는 로딩 UI를 표시하여 잘못된 메뉴가 일시적으로 노출되는 현상을 방지하였다.

### 11. Protected Route & Nested Layout

ProtectedRoute 컴포넌트를 구현하여 인증된 사용자에게만 보호된 페이지를 렌더링하도록 구성하였다.

적용 경로:

- /trips
- /favorites

Next.js App Router의 Nested Layout을 활용하여 기존 페이지를 직접 수정하지 않고 하위 라우트에도 동일한 인증 정책을 적용할 수 있도록 설계하였다.

인증 확인 중에는 로딩 UI를 표시하고, 비로그인 사용자는 router.replace()를 통해 로그인 페이지로 이동시킨다.

### 12. Global 401 Error Handling

인증이 필요한 API에서 401 Unauthorized 응답이 발생하면 공통 인증 만료 이벤트를 발생시키도록 구현하였다.

```text
Protected API Request
    ↓
401 Unauthorized
    ↓
Auth Expired Event
    ↓
Remove JWT
    ↓
Reset User State
    ↓
Redirect to Login Page
```

일반 로그인 실패와 인증 토큰 오류를 구분하기 위해 requiresAuth 옵션을 활용하였다.

403, 422, 429, 500 응답 및 네트워크 연결 실패는 자동 로그아웃 대상으로 처리하지 않는다.

### 13. Event-Driven Authentication

API Client와 React Context 사이의 직접적인 의존성을 줄이기 위해 브라우저 이벤트 기반 통신을 적용하였다.

```typescript
window.dispatchEvent(
  new Event("tripcs:auth-expired"),
);
```

AuthProvider에서 해당 이벤트를 구독하고 Effect Cleanup을 통해 이벤트 리스너를 제거하도록 구현하였다.

### 14. Race Condition Handling

비동기 인증 요청이 완료되기 전에 로그아웃 또는 새로운 로그인 요청이 발생할 수 있는 상황을 고려하였다.

다음 두 가지 보호 로직을 적용하였다.

1. API 요청 당시 JWT와 현재 JWT 비교
2. useRef를 활용한 인증 요청 버전 관리

이전 요청의 응답이 새로운 인증 상태를 덮어쓰거나 로그아웃된 사용자의 상태를 복원하는 문제를 줄이도록 설계하였다.

### 15. Troubleshooting

#### PostgreSQL Port Binding Error

문제:

```text
ports are not available:
127.0.0.1:5432
```

Windows 호스트에서 PostgreSQL의 5432 포트 바인딩이 실패하였다.

해결:

```yaml
ports:
  - "127.0.0.1:5433:5432"
```

컨테이너 내부 포트는 유지하고 호스트 포트를 5433으로 변경하였다.

5432 포트의 바인딩 실패 원인이 다른 프로세스의 점유인지 Windows 포트 예약 정책인지는 확정하지 않았다.

#### Redis Connection Configuration

로컬 FastAPI에서 Docker Redis에 접근할 수 있도록 호스트 포트를 공개하였다.

```yaml
ports:
  - "127.0.0.1:6379:6379"
```

#### API Client Export Error

API Client 수정 과정에서 기존 Health Check 함수가 누락되어 TypeScript import 오류가 발생하였다.

기존 getHealth()와 getReadiness() 함수를 복원하여 기존 기능과의 호환성을 유지하였다.

### 16. Security Considerations

- 프론트엔드 ProtectedRoute는 백엔드 권한 검사를 대체하지 않는다.
- JWT의 서명 및 만료 여부는 백엔드에서 검증한다.
- localStorage에 저장된 JWT는 XSS 공격에 노출될 수 있다.
- 로그아웃은 클라이언트의 인증 정보를 삭제하며 서버에서 JWT를 즉시 폐기하는 기능은 아니다.
- 현재 JWT 만료 처리는 인증 API의 401 응답을 기반으로 동작한다.
- 네트워크 오류와 인증 실패를 구분하여 불필요한 로그아웃을 방지한다.

향후 HttpOnly Cookie, Refresh Token Rotation, Token Revocation 및 탭 간 인증 상태 동기화를 고려할 수 있다.


### 17. 학습 성과

단순한 로그인 API 연동에서 확장하여 토큰 관리, 전역 인증 상태, 사용자 정보 복원, 페이지 접근 제한 및 공통 인증 오류 처리를 포함하는 프론트엔드 인증 시스템을 구현하였다.

인증 기능의 책임을 모듈별로 분리하고 비동기 요청의 경쟁 상태와 서버·클라이언트 간 실행 환경 차이를 고려하면서 유지보수성과 안정성을 개선하였다.

# Day 39 - Trip Management: Read & Create

## 1. 학습 목표 (Learning Objectives)

- Next.js와 FastAPI 여행 관리 API 연동
- TypeScript 기반 API 요청 및 응답 타입 정의
- JWT 인증 기반 사용자별 여행 데이터 조회
- 재사용 가능한 TripCard 컴포넌트 구현
- 비동기 데이터 상태 관리
- Controlled Component 기반 여행 생성 폼 구현
- 프론트엔드 입력값 검증
- 중복 API 요청 방지
- Callback Props를 활용한 컴포넌트 간 데이터 전달
- Immutable State Update를 활용한 목록 갱신
- 사용자별 데이터 접근 권한 검증

## 2. 주요 구현 기능 (Implemented Features)

| 기능 | 설명 |
|---|---|
| Trip List | 로그인한 사용자의 여행 목록 조회 |
| Trip Card | 여행 제목, 목적지, 날짜 및 기간 표시 |
| Trip Creation | 새로운 여행 생성 |
| Loading State | API 요청 진행 상태 표시 |
| Error State | 오류 메시지 및 재시도 기능 |
| Empty State | 여행 데이터가 없는 경우 안내 |
| Form Validation | 필수 입력값, 글자 수 및 날짜 검증 |
| Duplicate Submission Prevention | 동일 폼의 중복 제출 제한 |
| State Update | 생성 성공 후 여행 목록 즉시 갱신 |
| Responsive UI | 화면 크기에 따른 반응형 카드 배치 |
| Authorization | 사용자별 여행 데이터 접근 제어 |

## 3. 프로젝트 파일 구조

```text
frontend/src/
├── app/
│   └── trips/
│       ├── layout.tsx
│       └── page.tsx
├── components/
│   ├── TripCard.tsx
│   ├── TripList.tsx
│   └── TripCreateForm.tsx
├── lib/
│   ├── api.ts
│   ├── token.ts
│   ├── auth-events.ts
│   └── trip.ts
├── contexts/
│   └── AuthContext.tsx
└── types/
    └── trip.ts
```

신규 파일 5개와 기존 페이지 파일 1개를 수정하였다.

기존 JWT 인증 시스템, ProtectedRoute, 공통 API Client 및 백엔드 여행 API는 재사용하였다.

## 4. System Architecture

```text
Browser
   │
   ▼
ProtectedRoute
   │
   ▼
TripsPage
   │
   ▼
TripList
   ├── TripCard
   └── TripCreateForm
          │
          ▼
      Trip API
          │
          ▼
      API Client
          │
          ▼
      JWT Authentication
          │
          ▼
      FastAPI
          │
          ▼
      PostgreSQL
```

Server Component와 Client Component의 역할을 분리하고 API 요청 로직을 별도의 모듈로 관리하였다.

## 5. Backend API Integration

기존 FastAPI 여행 관리 API 중 목록 조회 및 생성 기능을 프론트엔드와 연동하였다.

| Method | Endpoint | Description | Status |
|---|---|---|---|
| GET | /trips | 사용자별 여행 목록 조회 | 200 OK |
| POST | /trips | 새로운 여행 생성 | 201 Created |

두 API 모두 JWT 인증이 필요하다.

여행 상세 조회, 수정 및 삭제 기능은 이후 단계에서 연동할 예정이다.

## 6. TypeScript Type Definition

Backend Pydantic Schema를 기반으로 TypeScript 타입을 정의하였다.

```typescript
export interface TripCreateRequest {
  title: string;
  destination: string;
  start_date: string;
  end_date: string;
}

export interface TripResponse {
  id: number;
  title: string;
  destination: string;
  start_date: string;
  end_date: string;
  created_at: string;
  destination_latitude: number | null;
  destination_longitude: number | null;
}
```

Python의 date 및 datetime은 JSON 응답에서 문자열로 전달되므로 TypeScript에서도 string 타입으로 정의하였다.

목적지 좌표는 null일 수 있으므로 Union Type을 사용하였다.

TypeScript 타입은 컴파일 단계의 안정성을 제공하지만 런타임 응답 검증을 보장하지는 않는다.

## 7. Trip API Module

여행 관련 HTTP 요청을 별도의 API 모듈로 분리하였다.

```typescript
export function getTrips(): Promise<TripResponse[]> {
  return apiFetch<TripResponse[]>(
    "/trips",
    { method: "GET" },
    true,
  );
}
```

```typescript
export function createTrip(
  data: TripCreateRequest,
): Promise<TripResponse> {
  return apiFetch<TripResponse>(
    "/trips",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    },
    true,
  );
}
```

기존 API Client의 requiresAuth 옵션을 활용하여 JWT Authorization Header를 자동으로 추가하였다.

공통 오류 처리 및 인증 만료 처리 로직도 재사용하였다.

## 8. TripList Component

TripList는 여행 목록 조회와 UI 상태 관리를 담당하는 Client Component이다.

주요 상태:

- trips: 여행 목록
- loading: API 요청 진행 상태
- error: 오류 메시지
- retryCount: API 재요청 실행 기준
- showCreateForm: 여행 생성 폼 표시 여부
- success: 여행 생성 성공 메시지

useEffect를 사용하여 컴포넌트 마운트 및 재시도 시 여행 목록을 조회하도록 구현하였다.

## 9. Async State Management

비동기 API 요청에 따른 네 가지 UI 상태를 구현하였다.

| State | Description |
|---|---|
| Loading | 여행 목록 조회 중 |
| Error | API 요청 실패 |
| Empty | 여행 데이터 없음 |
| Success | 여행 목록 정상 표시 |

오류 발생 시 다시 시도 버튼을 제공하여 페이지 전체를 새로고침하지 않고 API 요청을 재실행할 수 있도록 하였다.

## 10. Effect Cleanup

비동기 요청 처리 과정에서 이전 요청의 응답이 불필요한 상태 변경을 발생시키지 않도록 Cleanup Function을 적용하였다.

```typescript
useEffect(() => {
  let cancelled = false;

  async function loadTrips() {
    try {
      const data = await getTrips();

      if (!cancelled) {
        setTrips(data);
      }
    } catch (error) {
      // Error handling
    }
  }

  void loadTrips();

  return () => {
    cancelled = true;
  };
}, [retryCount]);
```

컴포넌트가 언마운트되거나 Effect가 다시 실행될 때 이전 요청의 결과를 무시하도록 설계하였다.

실제 HTTP 요청 자체를 취소하는 AbortController 방식과는 구분된다.

## 11. TripCard Component

개별 여행 데이터를 표시하는 재사용 가능한 컴포넌트를 구현하였다.

TripCard는 API 호출을 직접 수행하지 않고 부모 컴포넌트로부터 TripResponse 객체를 Props로 전달받는다.

표시 정보:

- 여행 제목
- 여행 목적지
- 여행 시작일
- 여행 종료일
- 여행 기간

여행 기간은 종료일과 시작일의 차이에 1을 더하여 계산하였다.

```typescript
const duration =
  Math.round(
    (Date.parse(endDate) - Date.parse(startDate))
      / 86400000,
  ) + 1;
```

당일 여행과 숙박 여행을 구분하여 표시하였다.

## 12. Responsive Design

Tailwind CSS의 반응형 Grid를 적용하였다.

```tsx
<div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
```

| Device | Grid Columns |
|---|---|
| Mobile | 1 |
| Tablet | 2 |
| Desktop | 3 |

여행 목록을 다양한 화면 크기에서 사용할 수 있도록 구현하였다.

## 13. TripCreateForm Component

여행 생성 폼을 별도의 Client Component로 구현하였다.

사용자 입력값:

- 여행 제목
- 여행 목적지
- 시작일
- 종료일

Controlled Component 패턴을 적용하여 입력값을 React State로 관리하였다.

여행 생성 폼은 기존 여행 목록 페이지 내부에서 열고 닫을 수 있도록 구성하였다.

## 14. Form Validation

프론트엔드에서 다음 입력값 검증을 수행하였다.

- 필수 입력값 검증
- 공백 문자열 제거 및 검증
- 제목 및 목적지 최대 200자 제한
- 시작일 및 종료일 입력 확인
- 종료일이 시작일보다 빠른 경우 요청 제한

HTML 기본 검증과 JavaScript 검증을 함께 적용하였다.

프론트엔드 검증은 사용자 경험을 개선하기 위한 것이며 보안 및 데이터 무결성을 위한 최종 검증은 백엔드에서 수행해야 한다.

## 15. Duplicate Submission Prevention

useState와 useRef를 함께 사용하여 동일한 폼의 중복 제출을 제한하였다.

```typescript
const submitting = useRef(false);

if (submitting.current) {
  return;
}

submitting.current = true;
```

API 요청 진행 중에는 입력 필드와 제출 버튼을 비활성화하였다.

useRef를 활용하여 React 리렌더링 이전에도 중복 요청을 제한하도록 구현하였다.

서버 수준의 완전한 중복 생성 방지를 위해서는 Idempotency Key 등의 추가 설계가 필요하다.

## 16. Derived State

여행 기간은 시작일과 종료일을 기반으로 계산할 수 있으므로 별도의 State에 저장하지 않았다.

기존 상태로부터 계산할 수 있는 값을 Derived State로 처리하여 불필요한 상태 관리와 데이터 불일치 가능성을 줄였다.

## 17. Parent-Child Communication

Callback Props를 활용하여 여행 생성 결과를 부모 컴포넌트에 전달하였다.

```tsx
<TripCreateForm
  onCreated={handleTripCreated}
  onCancel={() => setShowCreateForm(false)}
/>
```

TripCreateForm은 입력값과 생성 요청을 관리하고 TripList는 전체 여행 목록과 폼 표시 상태를 관리한다.

컴포넌트 간 책임을 분리하고 단방향 데이터 흐름을 유지하였다.

## 18. Immutable State Update

여행 생성 성공 후 서버에서 반환한 TripResponse를 기존 목록에 추가하였다.

```typescript
setTrips((previous) => [
  trip,
  ...previous.filter(
    (item) => item.id !== trip.id,
  ),
]);
```

기존 배열을 직접 변경하지 않고 새로운 배열을 생성하였다.

동일한 ID의 항목이 중복 표시되는 것을 방지하고 별도의 GET 요청 없이 여행 목록을 갱신하였다.

서버의 성공 응답 이후 UI를 갱신하므로 Optimistic Update와는 구분된다.

## 19. Authentication & Authorization

기존 JWT 인증 시스템과 ProtectedRoute를 재사용하였다.

백엔드는 현재 로그인한 사용자의 ID를 기준으로 여행 데이터를 조회한다.

```python
db.query(Trip).filter(
    Trip.user_id == current_user.id
).all()
```

여행 생성 요청에는 user_id를 포함하지 않고 서버가 검증한 인증 정보를 사용하도록 구성하였다.

프론트엔드 페이지 접근 제한과 백엔드 리소스 접근 권한 검증을 분리하였다.

이를 통해 사용자별 데이터 격리를 지원하도록 설계하였다.

## 20. Troubleshooting

### Backend Connection Failure

Problem:

```text
Invoke-RestMethod:
원격 서버에 연결할 수 없습니다.
```

Troubleshooting:

- Docker 서비스 실행 상태 확인
- PostgreSQL 및 Redis 실행
- Uvicorn을 통한 FastAPI 서버 실행
- Backend Health Check 확인
- Frontend와 Backend 실행 환경 분리

Backend와 Frontend를 연동하기 위해서는 API 서버와 관련 데이터베이스 서비스가 정상적으로 실행되어 있어야 한다.

연결 실패의 정확한 원인은 별도의 실행 로그 확인이 필요하다.

## 21. Testing & Verification

### 확인된 기능

- [x] 여행 목록 조회 및 생성 기능 기본 동작
- [x] 여행 관리 페이지 연동

### 최종 검증 항목

- [ ] GET /trips 200 응답 확인
- [ ] POST /trips 201 응답 확인
- [ ] Loading, Error, Empty State 개별 검증
- [ ] 입력값 검증 및 중복 제출 제한
- [ ] 여행 생성 후 목록 즉시 갱신
- [ ] 새로고침 후 데이터 유지
- [ ] 사용자별 여행 목록 격리
- [ ] 다른 사용자의 여행 ID 접근 거부
- [ ] 인증되지 않은 API 요청 거부
- [ ] ESLint 검사
- [ ] TypeScript 검사
- [ ] Production Build
- [ ] Production Server 실행

개별 검증 결과에 따라 체크리스트를 업데이트한다.

## 22. Technical Improvements

향후 개선 예정 사항:

- 여행 상세 조회, 수정 및 삭제
- 명시적인 여행 목록 정렬 정책
- AbortController 기반 요청 취소
- 서버 수준의 Idempotency 처리
- 서버 응답 런타임 검증
- 자동화된 프론트엔드 통합 테스트
- 대량 여행 데이터에 대한 Pagination
- 서버 상태 관리 라이브러리 도입 검토

## 23. Tech Stack

Frontend:

- Next.js
- React
- TypeScript
- Tailwind CSS
- Fetch API

Backend:

- FastAPI
- Pydantic
- SQLAlchemy
- PostgreSQL
- Redis
- JWT

Infrastructure:

- Docker
- Docker Compose
- Git
- GitHub

## 24. Learning Outcomes

Day39에서는 기존 인증 시스템을 실제 여행 관리 기능에 적용하였다.

프론트엔드와 백엔드의 API 계약을 기반으로 타입을 정의하고, 컴포넌트 책임 분리와 비동기 상태 관리를 통해 여행 목록 조회 및 생성 기능을 구현하였다.

특히 사용자별 데이터 접근 제어, 입력값 검증, 중복 제출 제한, Callback Props 및 Immutable State Update를 활용하여 서비스의 사용성과 유지보수성을 개선하였다.

## 25. Next Step

Day 40 - Trip Management: Detail, Update & Delete

- 여행 상세 페이지 구현
- Dynamic Route 적용
- 여행 상세 조회 API 연동
- 여행 수정 기능
- 여행 삭제 기능
- 삭제 확인 UI
- HTTP 204 No Content 처리
- 리소스 접근 권한 검증

## Day 40 — Trip Detail, Update & Delete

### 개발 목표

- 여행 상세 페이지 및 동적 라우팅 구현
- 날짜별 여행 일정 렌더링
- 여행 수정 및 삭제 API 연동
- 여행 CRUD 기능 완성
- 사용자별 여행 데이터 접근 제어

### 주요 구현 기능

#### 1. Dynamic Routing

- Next.js App Router의 `/trips/[tripId]` 동적 라우팅 구현
- URL Parameter를 통한 여행 ID 식별
- 잘못된 ID에 대한 유효성 검증 및 404 처리
- ProtectedRoute를 활용한 비로그인 사용자 접근 제한
- TripCard와 여행 상세 페이지 연결

#### 2. Trip Detail

- GET `/trips/{trip_id}/detail` API 연동
- 여행 제목, 목적지, 시작일 및 종료일 표시
- 여행 기간 자동 계산
- 날짜별 여행 일정 및 세부 정보 렌더링
- Loading, Error, Empty State 및 재시도 기능 구현

#### 3. Trip Update

- PUT `/trips/{trip_id}` API 연동
- 기존 여행 데이터를 활용한 Controlled Form 초기화
- Dirty State Detection을 통한 불필요한 수정 요청 방지
- 제목, 목적지 및 여행 날짜 유효성 검증
- 여행 기간 변경 시 사용자 확인 절차 제공
- useRef를 활용한 중복 제출 방지
- 수정 성공 후 상세 데이터 재조회

#### 4. Trip Delete

- DELETE `/trips/{trip_id}` API 연동
- 삭제 전 사용자 확인 UI 구현
- 삭제 요청 중 중복 요청 및 수정 기능 제한
- 삭제 성공 후 router.replace()를 활용한 목록 페이지 이동
- 삭제 실패 및 네트워크 오류 처리

#### 5. API Client 개선

- HTTP 204 No Content 응답 처리
- 응답 본문이 없는 요청에 대한 JSON Parsing 오류 방지
- 기존 JWT Bearer 인증 및 공통 API 오류 처리 구조 재사용
- TypeScript Generic 기반 API 응답 타입 관리

### API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | /trips | 여행 생성 |
| GET | /trips | 내 여행 목록 조회 |
| GET | /trips/{trip_id} | 여행 기본 정보 조회 |
| GET | /trips/{trip_id}/detail | 여행 상세 및 날짜별 일정 조회 |
| PUT | /trips/{trip_id} | 여행 수정 |
| DELETE | /trips/{trip_id} | 여행 삭제 |

### Frontend Structure

```text
frontend/src/
├── app/
│   └── trips/
│       └── [tripId]/
│           └── page.tsx
├── components/
│   ├── TripCard.tsx
│   ├── TripDetail.tsx
│   ├── TripEditForm.tsx
│   └── TripDeleteButton.tsx
├── lib/
│   ├── api.ts
│   └── trip.ts
└── types/
    └── trip.ts
```

### Technical Decisions

- Dynamic Routing을 통한 여행별 상세 URL 구성
- Server Component와 Client Component의 역할 분리
- 수정 및 삭제 기능의 컴포넌트 분리를 통한 관심사 분리
- Mutation 이후 Refetch를 통한 서버 데이터 동기화
- JWT 인증 및 백엔드 소유권 검증을 활용한 사용자별 데이터 보호
- useRef 기반 요청 잠금과 useState 기반 UI 상태 관리

### Troubleshooting

| Issue | Cause / Investigation | Solution |
|---|---|---|
| TS2306: File is not a module | 모듈로 인식할 수 없는 파일 | 컴포넌트 코드 및 export 구문 확인 |
| TS2305: No exported member | API 함수 export 누락 가능성 | API 모듈 및 import/export 확인 |
| TS7006: Implicit any | 응답 타입 연결 누락에 따른 타입 추론 실패 가능성 | TypeScript 응답 인터페이스 연결 |
| HTTP 204 JSON Parsing | 응답 본문이 없는 DELETE 요청 | 204 응답 분기 처리 |
| FastAPI Connection Failure | 백엔드 서버 연결 불가 | Uvicorn 실행 및 포트 확인 |
| Readiness Degraded | PostgreSQL 및 Redis 연결 실패 | Docker 서비스 및 연결 상태 확인 |
| Docker Engine Connection Failure | Docker Linux Engine 연결 불가 | Docker Desktop 실행 및 Engine 상태 확인 |

### Verification Checklist

- [ ] ESLint
- [ ] TypeScript Type Check
- [ ] Next.js Route Type Generation
- [ ] Production Build
- [ ] Trip CRUD Integration Test
- [ ] JWT Authentication Test
- [ ] Resource Ownership Verification
- [ ] HTTP 204 Response Handling

### Learning Outcomes

- Next.js Dynamic Routing
- React Controlled Components
- Dirty State Detection
- Component Composition
- Callback Props
- Mutation and Refetch
- REST API CRUD Integration
- HTTP Status Code Handling
- Resource Ownership and IDOR Prevention
- Production Build Verification

### Next Step

Day 41 — 날짜별 여행 일정 생성, 수정 및 삭제 기능 구현

## Day 41 — Schedule Management & Itinerary Optimization

### 목표

여행 상세 페이지에서 날짜별 일정을 관리할 수 있도록 프론트엔드와 FastAPI Schedule API를 연동하고, 시간 충돌 검증 및 일정 순서 변경 기능을 구현한다.

### 구현 기능

- 날짜별 일정 조회 및 표시
- 일정 생성, 수정, 삭제 기능
- 일정 제목, 시작 시간, 종료 시간, 장소, 메모 입력
- 시작 시간과 종료 시간의 유효성 검증
- 동일 날짜 내 일정 시간 충돌 검사
- 일정 수정 시 자기 자신을 충돌 검사에서 제외
- 수동 일정 순서 변경 및 DB 저장
- 시작 시간 기준 정렬
- 시간 미정 일정 지원
- 삭제 확인 UI
- 중복 API 요청 방지
- 날짜 간 동시 작업 제한
- 일정 작업 중 여행 수정 및 삭제 제한
- 데이터 재조회 중 기존 화면 유지
- API 오류 처리 및 재조회 기능

### API Integration

| Method | Endpoint | Description |
|---|---|---|
| GET | `/trip-days/{trip_day_id}/schedules` | 날짜별 일정 조회 |
| GET | `/trip-days/{trip_day_id}/schedules/{schedule_id}` | 개별 일정 조회 |
| POST | `/trip-days/{trip_day_id}/schedules` | 일정 생성 |
| PUT | `/trip-days/{trip_day_id}/schedules/{schedule_id}` | 일정 수정 |
| DELETE | `/trip-days/{trip_day_id}/schedules/{schedule_id}` | 일정 삭제 |
| PUT | `/trip-days/{trip_day_id}/schedules/reorder` | 일정 순서 변경 |
| GET | `/trips/{trip_id}/detail` | 여행 상세 데이터 재조회 |

모든 일정 관리 API는 기존 JWT 인증 기반 API Client를 사용한다.

### Frontend Architecture

```text
frontend/src/
├── components/
│   ├── TripDetail.tsx
│   ├── TripDayCard.tsx
│   ├── TripDeleteButton.tsx
│   ├── ScheduleCreateForm.tsx
│   ├── ScheduleEditForm.tsx
│   └── ScheduleDeleteButton.tsx
├── lib/
│   └── schedule.ts
├── types/
│   ├── trip.ts
│   └── schedule.ts
└── utils/
    └── schedule.ts
```

### Technical Decisions

#### 1. Component Separation

일정 생성, 수정, 삭제 기능을 독립적인 컴포넌트로 분리하여 유지보수성과 재사용성을 높였다.

#### 2. Schedule Conflict Detection

두 일정의 시간 범위가 겹치는지 다음 조건으로 검사한다.

```typescript
existingStart < newEnd &&
existingEnd > newStart
```

종료 시간과 다음 일정의 시작 시간이 동일한 경우에는 충돌로 처리하지 않는다.

프론트엔드 검증은 사용자 경험 개선을 위해 사용하며, 최종 데이터 검증은 백엔드에서 수행한다.

#### 3. Manual and Time-based Sorting

- Manual Sorting: order_index 기준 정렬
- Time-based Sorting: start_time 기준 정렬
- 수동 순서 변경 시 전체 일정의 order_index를 재할당하여 서버에 저장
- 시간순 정렬은 클라이언트 표시 순서만 변경

#### 4. State Lifting

TripDetail 컴포넌트에서 activeDayId 상태를 관리하여 날짜 간 작업 충돌을 제한한다.

일정 생성 또는 수정 중에는 다른 날짜의 일정 작업과 여행 자체의 수정 및 삭제 작업을 제한한다.

#### 5. Background Refresh

최초 로딩과 데이터 재조회 상태를 분리하였다.

일정 변경 후 기존 화면을 유지하면서 최신 데이터를 조회하여 컴포넌트의 정렬 상태가 불필요하게 초기화되는 문제를 개선하였다.

#### 6. Duplicate Request Prevention

useState를 사용하여 요청 진행 상태를 화면에 반영하고, useRef를 사용하여 동일 컴포넌트에서 중복 요청이 발생하는 것을 방지한다.

### Troubleshooting

#### Windows Port Binding Error — WinError 10013

- 증상: 로컬 Uvicorn 실행 시 8000번 포트 바인딩 오류 발생
- 확인 사항: Docker API 컨테이너가 동일한 포트를 사용 중인 상태
- 대응: Docker API 컨테이너를 중지하고 로컬 FastAPI 서버를 실행하도록 개발 환경을 분리

```powershell
docker compose stop api
```

#### TypeScript TS2741 — Missing Required Property

- 증상: TripDayCard의 필수 onBusyChange Props가 전달되지 않아 타입 검사 실패
- 원인: 자식 컴포넌트의 인터페이스 변경 사항이 부모 컴포넌트에 반영되지 않음
- 대응: TripDetail에서 activeDayId 상태와 Callback을 연결

```tsx
onBusyChange={(busy) =>
  handleDayBusyChange(day.id, busy)
}
```

#### ESLint — Unused Import

- 증상: getScheduleErrorMessage 함수의 미사용 import 경고
- 대응: 일정 생성 및 수정 컴포넌트의 API 오류 처리 로직에 해당 함수를 연결

### Verification

검증 명령어:

```bash
npm run lint
npx next typegen
npx tsc --noEmit
npm run build
```

검증 대상:

- 일정 CRUD 및 데이터 영속성
- 일정 시간 유효성 및 충돌 검사
- 일정 순서 변경
- 수동 정렬 및 시간순 정렬
- 중복 요청 및 UI 작업 충돌 방지
- JWT 인증 및 리소스 소유권 검증
- 네트워크 오류 처리
- Production Build

### Known Limitations

- UI 작업 잠금은 동일 페이지를 기준으로 동작한다.
- 여러 브라우저 탭의 동시 수정에 대한 별도의 동시성 제어는 구현하지 않았다.
- 페이지 이탈 시 미저장 입력을 보호하는 기능은 추가 개선이 필요하다.
- 장소 검색 API와 일정 장소 선택 UI는 이후 단계에서 연동할 예정이다.

### Next Step

Day 42 — Place Search & Schedule Place Integration

- 장소 검색 API 연동
- 장소 검색 결과 표시
- 검색 결과에서 장소 선택
- 일정과 장소 데이터 연결
- 장소 상세 정보 표시

## Day 42 — Place Search & Schedule Integration

### 1. Overview

Google Places API 기반 장소 검색 기능을 Next.js 프론트엔드에 연동하고, 검색 결과를 여행 일정과 연결하는 기능을 구현하였다.

기존의 장소 이름 직접 입력 방식과 함께 실제 장소 데이터를 검색하고 선택할 수 있도록 개선하였다.

### 2. Implemented Features

- Google Places API 기반 장소 검색
- 여행 목적지 좌표 기반 검색 결과 보정
- 장소 검색 결과 카드
- 검색 로딩 및 오류 처리
- AbortController 기반 검색 요청 취소
- 오래된 검색 응답 반영 방지
- 장소 선택 및 선택 해제
- 장소 직접 입력 및 검색 방식 지원
- 일정 생성 시 장소 DB 저장
- 일정 수정 시 기존 장소 ID 재사용
- 장소 연결 변경 및 해제
- 장소 주소, 카테고리 및 좌표 표시
- Google Maps 외부 링크 연동
- 기존 일정 시간 충돌 검증 유지

### 3. API Integration

| Method | Endpoint | Description |
|---|---|---|
| GET | /places/search | 외부 장소 검색 |
| POST | /places | 장소 DB 저장 |
| POST | /trip-days/{trip_day_id}/schedules | 장소가 연결된 일정 생성 |
| PUT | /trip-days/{trip_day_id}/schedules/{schedule_id} | 일정 및 장소 수정 |
| GET | /trips/{trip_id}/detail | 최신 여행 및 장소 정보 조회 |

### 4. Frontend Structure

```text
frontend/src/
├── types/
│   ├── place.ts
│   └── schedule.ts
├── lib/
│   └── place.ts
└── components/
    ├── PlaceSearch.tsx
    ├── PlaceSearchCard.tsx
    ├── SelectedPlaceCard.tsx
    ├── SchedulePlaceInfo.tsx
    ├── ScheduleCreateForm.tsx
    ├── ScheduleEditForm.tsx
    └── TripDayCard.tsx
```

### 5. Place Search Architecture

```text
User
  ↓
PlaceSearch Component
  ↓
Place API Client
  ↓
FastAPI
  ↓
Redis Cache Lookup
  ├── Cache Hit → Cached Results
  └── Cache Miss
        ↓
      Google Places API
        ↓
      Redis Cache Storage
        ↓
      Search Results
```

기존 백엔드의 Redis 캐싱 기능을 활용하여 반복적인 외부 API 호출을 줄이는 구조를 유지하였다.

장소 검색 결과의 캐시 만료 시간은 1,800초이다.

### 6. Schedule Integration Flow

```text
Search Place
  ↓
Select Place
  ↓
React State
  ↓
Submit Schedule
  ↓
Validate Schedule
  ↓
POST /places
  ↓
Receive Internal Place ID
  ↓
POST or PUT Schedule
  ↓
Refetch Trip Detail
  ↓
Render Updated Schedule
```

장소 선택 즉시 DB에 저장하지 않고 일정 제출 시점에 저장하도록 설계하였다.

이를 통해 사용자가 장소를 선택한 후 일정을 취소하는 경우 불필요한 장소 저장 요청을 줄일 수 있다.

### 7. Place Input Strategy

| Mode | place | place_id |
|---|---|---|
| Manual | 직접 입력한 장소 이름 | null |
| Search | 검색한 장소 이름 | DB Place ID |

직접 입력 방식과 검색 방식 모두 지원하며, 검색한 장소는 내부 Place ID를 통해 일정과 연결한다.

### 8. Technical Decisions

#### Sequential API Requests

장소 저장 API의 응답으로 반환되는 내부 Place ID가 일정 저장 요청에 필요하므로 두 요청을 순차적으로 실행하였다.

#### Place ID Reuse

기존 장소가 연결된 일정에서 제목, 시간 또는 메모만 변경하는 경우 기존 장소 ID를 재사용하도록 구현하였다.

#### Duplicate Place Handling

기존 백엔드의 external_place_id 기반 장소 조회 기능을 활용하여 동일한 외부 장소의 반복 저장을 줄였다.

#### Request Cancellation

AbortController를 활용하여 검색 취소 및 컴포넌트 unmount 시 불필요한 응답 처리를 방지하였다.

요청 식별자를 함께 사용하여 오래된 검색 응답이 최신 검색 결과를 덮어쓰지 않도록 구현하였다.

#### Timeout Strategy

외부 장소 API의 재시도 정책을 고려하여 장소 검색 요청에는 별도의 40초 Timeout을 적용하였다.

#### Component Separation

검색, 검색 결과 표시, 선택된 장소 표시, 저장된 장소 상세 표시의 책임을 각각의 컴포넌트로 분리하였다.

#### Google Maps Integration

별도의 지도 SDK를 추가하지 않고 장소 이름, 좌표 및 외부 장소 ID를 활용하여 Google Maps URL을 생성하였다.

### 9. Troubleshooting

#### TS2741 — Missing Required Property

문제:

ScheduleCreateForm에 필수 tripId Props를 추가한 후 부모 컴포넌트에서 해당 값을 전달하지 않아 TypeScript 오류가 발생하였다.

원인:

부모 컴포넌트와 자식 컴포넌트의 Props 인터페이스 불일치.

해결:

```tsx
<ScheduleCreateForm
  tripId={day.trip_id}
  tripDayId={day.id}
  nextOrderIndex={nextOrderIndex}
  schedules={day.schedules}
  onCreated={handleCreated}
  onCancel={handleCancelCreate}
/>
```

여행 ID와 여행 날짜 ID의 역할을 구분하여 전달하도록 수정하였다.

#### Nested Form Prevention

일정 생성 및 수정 form 내부에서 장소 검색 컴포넌트를 사용하므로 중첩 form 구조를 방지하였다.

검색 버튼에 type="button"을 적용하고 Enter 키 입력을 별도로 처리하였다.

#### Partial Failure Handling

장소 저장 성공 후 일정 저장에 실패할 경우 이미 반환된 Place ID를 React State에 유지하여 재시도 시 활용하도록 구현하였다.

### 10. Validation & Testing

검증 대상:

- 장소 검색 및 검색 결과 표시
- 검색 요청 취소
- 장소 선택 및 선택 해제
- 장소 저장 및 일정 연결
- 동일 장소 ID 재사용
- 기존 장소 유지 및 변경
- 장소 연결 해제
- 시간 충돌 검증
- Redis 캐시 키 및 TTL 확인
- Google Maps 링크
- 기존 일정 관리 기능 회귀 테스트

정적 검사 및 Production Build 명령어:

```bash
npm run lint
npx next typegen
npx tsc --noEmit
npm run build
```

### 11. Security & Limitations

- Google Places API Key는 백엔드 환경변수로 관리한다.
- 장소 저장 API의 서버 측 인증 정책은 추가 개선이 필요하다.
- 장소 저장과 일정 저장은 별도의 API 요청이므로 단일 트랜잭션으로 처리되지 않는다.
- 동시 요청에 대한 장소 중복 저장 방지는 추가 검증이 필요하다.
- 검색 요청 취소가 백엔드 및 외부 API 요청의 실행 중단까지 보장하지는 않는다.
- 외부 장소 데이터의 저장 및 캐싱 정책은 Google Maps Platform 이용약관에 맞게 추가 검토해야 한다.
- 실제 지도 렌더링은 향후 지도 기능에서 구현할 예정이다.

### 12. Next Step

Day 43 — Favorite Place Management

- 즐겨찾기 API 연동
- 장소 즐겨찾기 추가 및 삭제
- 사용자별 즐겨찾기 목록
- 즐겨찾기 장소의 일정 재사용
- 즐겨찾기 페이지 UI 개선


## Day 43 — 즐겨찾기 관리 및 장소 재사용

### 개발 목표

- 사용자별 즐겨찾기 장소 관리 기능 구현
- React Context 기반 즐겨찾기 전역 상태 관리
- 장소 검색 결과와 일정 카드의 즐겨찾기 상태 동기화
- 기존 장소 데이터 재사용을 통한 불필요한 API 호출 감소

### 구현 기능

#### 1. Favorite API Client

- FavoriteCreateRequest, FavoriteResponse 타입 정의
- 즐겨찾기 조회, 추가, 삭제 API 연동
- JWT Bearer Token 기반 인증 요청
- HTTP 상태 코드에 따른 오류 처리

| Method | Endpoint | Description |
|---|---|---|
| GET | /favorites | 사용자 즐겨찾기 목록 조회 |
| POST | /favorites | 즐겨찾기 추가 |
| DELETE | /favorites/{place_id} | 즐겨찾기 삭제 |

#### 2. FavoriteContext

- React Context를 활용한 전역 즐겨찾기 상태 관리
- AuthContext와 연동한 사용자별 상태 초기화
- 로그인 이후 즐겨찾기 목록 조회
- 서버 요청 성공 이후 클라이언트 상태 업데이트
- 사용자 변경 시 기존 즐겨찾기 상태 초기화
- useRef 기반 중복 요청 방지
- 인증 상태 변경 시 이전 요청 결과 반영 방지

#### 3. FavoriteButton

- 재사용 가능한 즐겨찾기 토글 컴포넌트 구현
- 장소 검색 결과 및 일정 장소 카드 연동
- 즐겨찾기 여부에 따른 하트 UI 변경
- 요청 처리 중 버튼 비활성화
- aria-pressed를 활용한 접근성 개선
- 오류 발생 시 서버 상태 재조회 지원

#### 4. 즐겨찾기 관리 페이지

- 반응형 장소 카드 UI
- 장소 이름, 주소, 카테고리, 좌표 표시
- 클라이언트 기반 검색 필터
- 즐겨찾기 삭제 및 목록 자동 업데이트
- 로딩, 오류, 빈 목록 UI
- Google Maps 외부 링크 제공
- ProtectedRoute 기반 인증 사용자 접근 제한

#### 5. 즐겨찾기 장소 일정 재사용

일정 생성 및 수정 화면에서 세 가지 장소 입력 방식을 지원한다.

- 직접 입력
- Google Places 검색
- 즐겨찾기 장소 선택

FavoritePlacePicker를 구현하여 기존에 저장된 PlaceResponse와 내부 Place ID를 일정에 재사용한다.

이미 저장된 장소를 선택하면 Google Places 검색 및 장소 저장 API를 다시 호출하지 않고 일정에 연결할 수 있다.

### 데이터 흐름

```text
AuthContext
    └── FavoriteProvider
            ├── FavoriteButton
            ├── FavoriteList
            └── FavoritePlacePicker
                    ├── ScheduleCreateForm
                    └── ScheduleEditForm
```

### API 호출 최적화

| 요청 | 일반 장소 검색 | 즐겨찾기 재사용 |
|---|---:|---:|
| 장소 검색 | 1 | 0 |
| 장소 저장 | 1 | 0 |
| 일정 생성 또는 수정 | 1 | 1 |
| 여행 상세 재조회 | 1 | 1 |
| 합계 | 4 | 2 |

즐겨찾기 목록이 이미 로드되어 있고 일반 장소 검색을 한 번 수행하는 경우를 기준으로, 일정 생성 및 수정 흐름의 API 호출 횟수를 4회에서 2회로 줄일 수 있도록 설계하였다.

### 기술적 문제 해결

#### 컴포넌트 간 상태 불일치

장소 검색 결과, 일정 카드, 즐겨찾기 페이지에서 각각 독립적으로 상태를 관리하면 동일 장소의 즐겨찾기 여부가 달라질 수 있다.

FavoriteContext를 공통 상태 저장소로 사용하여 동일한 장소를 참조하는 컴포넌트들이 일관된 상태를 표시하도록 구현하였다.

#### 중복 요청 및 네트워크 오류

- useRef Lock을 활용한 중복 쓰기 요청 방지
- 서버 성공 응답 이후 상태를 변경하는 방식 적용
- 네트워크 오류 발생 시 목록 재조회를 통한 상태 복구
- 백엔드 중복 즐겨찾기 검사 및 HTTP 409 처리

#### 장소 데이터 중복 저장

즐겨찾기에 저장된 내부 Place ID를 재사용하여 불필요한 장소 저장 요청을 제거하였다.

### 검증 항목

- 즐겨찾기 추가, 조회, 삭제
- 사용자별 즐겨찾기 데이터 격리
- 새로고침 이후 서버 데이터 복원
- 컴포넌트 간 즐겨찾기 상태 동기화
- 즐겨찾기 장소를 활용한 일정 생성 및 수정
- 즐겨찾기 삭제 이후 기존 일정 유지
- 인증 오류 및 네트워크 오류 처리
- ESLint, TypeScript, Next.js Production Build

### 기술적 한계 및 개선 방향

- 장소 저장과 즐겨찾기 추가를 단일 트랜잭션으로 처리하는 API 검토
- 브라우저 탭 간 즐겨찾기 상태 동기화
- 즐겨찾기 목록 페이지네이션
- 장소 저장 API의 서버 측 인증 강화
- 데이터베이스 동시성 제약조건 검증
- Google Maps URL 생성 로직 공통화
- 자동화된 프론트엔드 통합 테스트 도입

## Day 44 — 여행 일정 지도 시각화 및 외부 API 정책 대응

### 구현 목표

- 여행 일정의 장소 정보를 지도에 시각화
- 날짜별 마커 필터링
- 실제 일정 순서 기반 마커 번호 표시
- 지도 중심 및 확대 범위 자동 조절
- 외부 지도 API 오류 및 좌표 누락 대응

### 기술 스택

- Next.js
- React
- TypeScript
- Google Maps JavaScript API
- @vis.gl/react-google-maps

### 주요 구현 기능

- Google Maps 기반 지도 컴포넌트
- 날짜별 마커 색상 구분
- 수동 일정 순서 기반 마커 번호 계산
- InfoWindow를 활용한 일정 상세 정보 표시
- 전체 일정 및 날짜별 필터링
- fitBounds 기반 지도 범위 자동 조절
- 단일 좌표에 대한 중심 및 확대 수준 설정
- 유효하지 않은 좌표 및 빈 지도 처리
- API Key 누락 및 API 로딩 실패 대응
- Dynamic Import를 활용한 SSR 비활성화
- Feature Flag 기반 실제 여행 지도 활성화 제어

### 데이터 처리 구조

```text
Trip Detail API
    ↓
TripDetail
    ↓
TripDetailMap
    ↓
Map Data Transformation
    ↓
TripMapSection
    ↓
TripMap
    ↓
Google Maps
```

기존 여행 상세 API의 장소 정보를 재사용하도록 설계하여 지도 전용 Backend API를 추가하지 않았다.

### 기술적 의사결정

초기에는 Leaflet과 OpenStreetMap을 활용하여 지도 기능을 구현하였다.

이후 Google Places 콘텐츠의 지도 표시 제한을 검토하고 기존 장소 검색 서비스와의 정책 충돌을 방지하기 위해 Google Maps JavaScript API로 전환하였다.

지도 데이터 타입, 필터링 로직, 일정 순서 계산 로직을 분리하여 지도 라이브러리 변경 시 기존 비즈니스 로직을 재사용할 수 있도록 설계하였다.

### 환경 변수

```dotenv
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=
NEXT_PUBLIC_TRIP_MAP_ENABLED=false
```

프론트엔드 지도 API Key와 Backend 장소 검색 API Key를 분리하고 웹사이트 및 API 사용 제한을 적용하도록 구성하였다.

### 트러블슈팅

| 문제 | 대응 |
|---|---|
| Leaflet SSR 환경 문제 | Dynamic Import 및 SSR 비활성화 |
| Google Places 지도 표시 제한 | Google Maps 기반으로 전환 |
| PowerShell scoped package 구문 오류 | 패키지 이름에 따옴표 적용 |
| Google Maps 전역 타입 인식 오류 | @types/google.maps 및 타입 선언 파일 추가 |
| ESLint peer dependency 충돌 | ESLint 9 호환 버전으로 조정 |
| minimatch Moderate 취약점 | npm audit 및 audit fix를 통한 대응 |

### 검증 명령어

```bash
npm run lint
npx next typegen
npx tsc --noEmit
npm run build
npm audit
```

### 현재 제한사항 및 향후 개선

- Google Places 데이터 저장 및 갱신 정책 개선 필요
- 정책 개선 전까지 실제 여행 지도 Feature Flag 비활성화
- 동일 좌표 마커 겹침 처리
- AdvancedMarker API 전환
- 지도 API 사용량 및 비용 모니터링
- 실제 이동 경로 및 예상 소요 시간 연동

현재 지도 기능은 테스트 데이터 기반 검증을 지원하며, 실제 여행 데이터 연동 구조를 마련하였다. 운영 환경에서의 실제 데이터 표시는 저장 정책 개선 이후 활성화할 예정이다.


## Day 45 — Google Places Data Architecture Refactoring

### 개발 목표

- Google Places 콘텐츠의 영구 저장 최소화
- Google Place ID 기반 장소 참조 구조 구현
- Place Details API를 활용한 실시간 장소 정보 조회
- 여행 CRUD와 외부 API 의존성 분리
- 기존 일정 및 즐겨찾기 관계 유지
- 변경된 서비스 계약에 맞춘 Regression Test 개선

### 1. 장소 데이터 저장 구조 개선

기존에는 Google Places API에서 반환한 장소 이름, 주소, 좌표, 카테고리를 PostgreSQL에 저장했다.

Day45에서는 외부 장소 콘텐츠의 영구 저장을 최소화하기 위해 Place ID 기반 참조 구조로 변경했다.

| 필드 | Before | After |
|---|---|---|
| id | 내부 PK | 내부 PK |
| name | 실제 장소 이름 | Google 장소 |
| address | 실제 주소 | NULL |
| latitude | 실제 위도 | NULL |
| longitude | 실제 경도 | NULL |
| category | 실제 카테고리 | NULL |
| external_place_id | Google Place ID | Google Place ID |
| source | 없음 | google / manual / unknown |

기존 Place PK를 유지하여 Schedule 및 FavoritePlace의 외래 키 관계를 변경하지 않고 저장 구조를 개선했다.

### 2. Alembic Migration

Place 모델에 데이터 출처를 구분하는 source 컬럼을 추가했다.

- google: Google Places 기반 장소
- manual: 직접 관리하는 장소
- unknown: 출처가 확인되지 않은 기존 장소

기존 external_place_id를 기준으로 레거시 장소의 출처를 잠정적으로 분류했다.

Migration 적용 전 PostgreSQL 백업을 생성하고, 백업 파일이 Git에 포함되지 않도록 .gitignore를 설정했다.

### 3. Place Details API

새로운 장소 상세 조회 API를 구현했다.

| Method | Endpoint | Description |
|---|---|---|
| GET | /places/search | 실시간 장소 검색 |
| POST | /places | 장소 참조 생성 |
| GET | /places/details | Google Place ID 기반 상세 조회 |

주요 구현 사항:

- JWT 인증 적용
- Redis 기반 Rate Limiting 유지
- Google Place ID 유효성 검증
- 외부 API Timeout 처리
- HTTP 오류 상태별 예외 처리
- 일시적 장애에 대한 Retry 및 Exponential Backoff
- 기존 Place ID 참조 재사용

### 4. Redis 장소 콘텐츠 캐싱 제거

기존 장소 검색 결과 캐싱 로직을 제거했다.

- 장소 검색 결과 Redis 저장 제거
- Cache Key 생성 함수 제거
- 장소 콘텐츠 TTL 제거
- 동일 검색어에 대한 실시간 API 조회
- 기존 Rate Limiting 기능 유지

Redis 전체를 제거하지 않고 장소 콘텐츠 캐싱에 해당하는 기능만 분리했다.

### 5. 여행 CRUD와 외부 API 의존성 분리

기존에는 여행 생성 및 수정 과정에서 Google API를 호출하여 목적지 좌표를 조회하고 저장했다.

변경 이후에는 여행 생성과 수정 시 외부 API를 호출하지 않는다.

**변경된 처리 흐름**

1. 사용자가 여행을 생성한다.
2. PostgreSQL에 여행 기본 정보를 저장한다.
3. 사용자가 여행 내 장소 검색을 요청한다.
4. 필요한 경우 목적지 좌표를 실시간으로 조회한다.
5. 목적지 기반 장소 검색을 실행한다.
6. 검색에 사용한 신규 좌표를 영구 저장하지 않는다.

이를 통해 여행 CRUD가 Google Places API 장애에 직접 의존하지 않도록 개선했다.

### 6. 일정 및 즐겨찾기 연동

Schedule과 FavoritePlace는 기존 Place PK를 참조하는 구조를 유지했다.

일정 생성 및 수정 시 place_id가 존재하면 별도의 place 문자열을 저장하지 않도록 Backend Service를 개선했다.

- 연결된 장소 이름의 중복 저장 방지
- 직접 입력 장소와 외부 장소 참조 분리
- 일정 삭제 시 Place 데이터 유지
- 즐겨찾기 삭제 시 다른 사용자 관계 유지
- 사용자별 즐겨찾기 데이터 격리

### 7. Frontend 실시간 장소 정보 조회

Next.js Frontend에서 저장된 장소 참조를 기반으로 실제 장소 정보를 조회하도록 변경했다.

| File | Responsibility |
|---|---|
| LivePlaceInfo.tsx | 실시간 장소 정보 표시 |
| usePlaceDetails.ts | 장소 상세 조회 상태 관리 |
| place-requests.ts | 진행 중인 동일 요청 중복 방지 |
| useFavoriteSearch.ts | 실시간 장소 정보 기반 즐겨찾기 검색 |
| useTripMapMarkers.ts | 실시간 장소 좌표 기반 마커 생성 |
| TripDetailMap.tsx | 여행 지도 데이터 연동 |
| FavoriteCard.tsx | 즐겨찾기 장소 표시 |
| SchedulePlaceInfo.tsx | 일정 장소 정보 표시 |
| FavoritePlacePicker.tsx | 즐겨찾기 장소 선택 |

주요 구현 사항:

- Custom Hook 기반 관심사 분리
- 진행 중인 Promise 재사용
- 완료된 장소 응답의 별도 영구 캐싱 미적용
- Batch 단위 상세 정보 요청
- Loading / Error / Retry 상태 처리
- 비동기 요청 결과의 컴포넌트 상태 반영 제어
- 기존 Google Maps 연동 구조 유지

### 8. Regression Test 개선

서비스 구조 변경 이후 기존 테스트에서 24개의 실패가 발생했다.

초기 테스트 결과:

- Total: 129
- Passed: 105
- Failed: 24

주요 실패 원인:

- 장소 생성 API의 JWT 인증 누락
- 제거된 Redis Cache 함수 참조
- 기존 목적지 좌표 저장 정책에 대한 Assertion
- 변경된 외부 API 의존성과 Mock 불일치

수정한 테스트 파일:

- tests/conftest.py
- tests/test_place.py
- tests/test_favorite.py
- tests/test_schedule.py
- tests/test_trip.py
- tests/test_redis_integration.py

새로운 서비스 계약에 맞춰 인증, 장소 참조 저장, 외부 API Mock, 사용자 격리, 실시간 조회 및 데이터 비저장 테스트를 개선했다.

### 9. Troubleshooting

#### Issue 1 — Pytest Collection ImportError

Problem:

    ImportError: cannot import name 'make_place_cache_key'

Cause:

Redis 장소 캐싱을 제거했지만 기존 테스트에서 삭제된 함수를 참조하고 있었다.

Solution:

- 제거된 Cache 관련 테스트 의존성 수정
- 중복 Pytest Fixture 통합
- Redis 연결 테스트 유지
- 장소 검색 결과 비캐싱 테스트 추가

#### Issue 2 — HTTP 401 Unauthorized

Problem:

기존 장소 생성 테스트에서 HTTP 201 대신 HTTP 401이 반환되었다.

Cause:

장소 생성 API에 JWT 인증이 추가되었지만 기존 테스트 요청에는 Authorization Header가 없었다.

Solution:

- 테스트용 JWT 인증 헤더 적용
- Google Place Details 공통 Mock Fixture 구현
- 인증 실패 케이스 별도 검증

#### Issue 3 — Destination Coordinate Assertion Failure

Problem:

기존 테스트에서 목적지 좌표가 NULL로 반환되어 Assertion이 실패했다.

Cause:

여행 생성 및 수정 시 목적지 좌표를 영구 저장하지 않는 구조로 변경되었다.

Solution:

- 목적지 좌표 비저장 테스트 구현
- SQLAlchemy를 통한 실제 테스트 DB 저장 상태 검증
- 여행 CRUD에서 외부 API가 호출되지 않는지 검증

### 10. Validation

| Validation | Status |
|---|---|
| Python Compile | Passed |
| Alembic Schema Check | Passed |
| Redis Legacy Place Cache Scan | No matching keys |
| Backend Regression Test | Passed — local execution |
| Frontend ESLint | Final verification pending |
| TypeScript Check | Final verification pending |
| Production Build | Final verification pending |
| Browser Integration Test | Final verification pending |
| Google Maps Policy Review | Pending |

### 11. Feature Flag

실제 여행 상세 지도 기능은 추가 정책 검토가 완료될 때까지 비활성화한다.

    NEXT_PUBLIC_TRIP_MAP_ENABLED=false

지도 테스트 페이지에서는 테스트용 데이터를 사용한다.

### 12. Trade-offs & Future Improvements

- 실시간 조회 증가에 따른 외부 API 비용 및 응답 지연 관리
- 전역 API 요청 동시성 제한 개선
- Google Place ID 동시 생성 시 중복 방지 강화
- 사용자 세션 변경에 따른 비동기 응답 처리 개선
- Google Maps 및 제3자 Attribution 요구사항 검토
- 기존 목적지 좌표 데이터의 처리 정책 확정
- 실제 여행 지도 Feature Flag 활성화 전 최종 검증

기존 목적지 좌표 데이터 1건은 삭제하지 않고 유지했다. 현재 변경은 외부 콘텐츠 저장 최소화를 위한 기술적 개선이며, Google Maps Platform 이용 정책에 대한 최종 준수 검증을 의미하지 않는다.

### 13. Today I Learned

- External API Dependency Management
- Reference-based Data Architecture
- Data Provenance
- Data Minimization
- Database Migration & Backup
- Regression Testing
- Pytest Fixture & Mock
- Test Isolation
- Exponential Backoff
- Promise Deduplication
- React Custom Hooks
- Batch Request Processing
- Feature Flag
- Backward Compatibility

### Day45 Summary

Google Places 콘텐츠를 직접 저장하는 구조에서 Place ID 기반 참조 및 실시간 조회 구조로 리팩토링했다.

기존 데이터베이스 관계를 유지하면서 외부 API 의존성을 분리하고, 변경된 서비스 계약에 맞춰 회귀 테스트를 개선했다.


## Day 46 — Place Attribution & Map UX Optimization

### 개발 목표

- Google Places API의 제3자 데이터 제공자 정보 처리
- 장소 검색 및 상세 조회 Attribution 응답 확장
- Frontend 공통 Attribution 컴포넌트 구현
- 동일 좌표의 여행 일정 마커 그룹화
- 날짜 필터 변경 시 지도 선택 상태 개선
- 불필요한 지도 Bounds 재계산 방지
- 개발용 지도 테스트 페이지의 운영 환경 접근 제한

### 1. Backend Attribution 처리

Google Places API의 Text Search 및 Place Details 요청 Field Mask에 Attribution 필드를 추가하였다.

- `places.attributions`
- `attributions`

외부 API 응답을 내부 응답 Schema로 변환하기 위해 `PlaceAttribution` 모델을 추가하였다.

| Field | Type | Description |
|---|---|---|
| provider | string | 데이터 제공자 이름 |
| provider_uri | string / null | 데이터 제공자 URL |

`parse_place_attributions()`를 통해 외부 응답의 형식 검증, 공백 제거, 중복 제거 및 URL 검증을 수행한다.

HTTP 및 HTTPS 이외의 URL Scheme과 사용자 인증 정보가 포함된 URL은 링크로 제공하지 않는다.

Attribution 정보는 PostgreSQL에 별도로 저장하지 않고 실시간 API 응답에 포함하도록 설계하였다.

### 2. Frontend Attribution Component

장소 데이터 출처를 일관되게 표시하기 위해 공통 `PlaceAttribution` 컴포넌트를 구현하였다.

적용 대상:

- PlaceSearchCard
- SelectedPlaceCard
- LivePlaceInfo
- FavoriteCard
- FavoritePlacePicker
- SchedulePlaceInfo
- Map InfoWindow

장소 출처를 `google`, `manual`, `unknown`으로 구분하고 Google 장소에 대한 출처 정보를 표시한다.

제3자 데이터 제공자 URL은 Frontend에서도 검증하며 외부 링크에는 `noopener noreferrer` 속성을 적용한다.

### 3. Same-coordinate Marker Grouping

기존에는 일정마다 개별 지도 마커를 생성하여 동일 장소를 여러 번 방문하는 경우 마커가 겹치는 문제가 있었다.

이를 해결하기 위해 좌표 기반 그룹화 알고리즘을 구현하였다.

```text
Schedule Markers
       |
       v
Coordinate Validation
       |
       v
Day Filtering
       |
       v
Coordinate-based Grouping
       |
       v
Google Maps Markers
       |
       v
Grouped InfoWindow
```

위도와 경도를 조합한 문자열을 Map 자료구조의 Key로 사용한다.

정확히 동일한 좌표의 일정은 하나의 그룹 마커로 표현하며 원본 좌표를 변경하지 않는다.

- 개별 마커: 일정 순서 표시
- 그룹 마커: 포함된 일정 개수 표시
- 동일 날짜 그룹: 날짜별 색상 유지
- 여러 날짜 그룹: 중립적인 색상 적용

정렬을 포함한 전체 시간 복잡도는 O(n log n), 추가 공간 복잡도는 O(n)이다.

### 4. Grouped InfoWindow

그룹 마커를 클릭하면 해당 위치에 등록된 전체 일정 목록을 확인할 수 있도록 개선하였다.

표시 정보:

- 여행 일차
- 일정 순서
- 일정 제목
- 장소 이름 및 주소
- 시작 및 종료 시간
- 일정 메모
- 장소 데이터 출처

일정 개수가 많아질 경우 InfoWindow 내부 스크롤을 사용한다.

### 5. React Selection State Optimization

초기 구현에서는 React key 변경을 통해 지도 선택 상태를 초기화하였다.

그러나 지도 전체가 재생성되는 문제가 있어 날짜 필터 및 일정 식별 정보를 기반으로 선택 상태만 초기화하도록 개선하였다.

그룹 객체 전체를 State에 저장하지 않고 그룹 ID를 저장하며 현재 그룹 목록에서 선택된 객체를 조회한다.

이를 통해 오래된 객체 참조 문제와 불필요한 지도 재생성을 줄이도록 설계하였다.

단, 표시할 마커가 없는 날짜에서는 지도 컴포넌트가 Unmount된다.

### 6. Map Bounds Optimization

기존 일정 단위 좌표 목록 대신 고유 좌표 집합을 기준으로 지도 Bounds를 계산한다.

좌표 집합을 정렬하고 문자열 Signature로 변환하여 useEffect의 의존성으로 사용한다.

동일 좌표에 일정이 추가되더라도 고유 좌표 집합이 변경되지 않으면 불필요한 fitBounds 호출을 방지할 수 있다.

- 단일 좌표 자동 Zoom: 15
- 다중 좌표 최대 자동 Zoom: 16
- 지도 이벤트 Listener Cleanup 적용

### 7. Development Map Test

개발용 지도 테스트 페이지에 동일 좌표 일정 및 빈 날짜 테스트 데이터를 추가하였다.

| Filter | Schedules with Coordinates | Map Markers |
|---|---:|---:|
| All | 7 | 4 |
| Day 1 | 3 | 2 |
| Day 2 | 3 | 2 |
| Day 3 | 0 | 0 |
| Day 4 | 1 | 1 |

위 수치는 테스트 Fixture 기준 예상 결과이다.

전체 일정 8개 중 좌표가 있는 일정 7개를 4개의 지도 마커로 표현하도록 구성하였다.

### 8. Production Access Control

개발용 `/map-test` 페이지에 Production 환경 접근 제한을 적용하였다.

```typescript
if (process.env.NODE_ENV === "production") {
  notFound();
}
```

운영 환경에서 불필요한 테스트 페이지 노출과 지도 API 사용을 방지하기 위한 조치이다.

실제 여행 지도는 공식 정책 검토 및 운영 환경 검증이 완료될 때까지 Feature Flag로 비활성화한다.

```env
NEXT_PUBLIC_TRIP_MAP_ENABLED=false
```

### 9. Testing & Verification

Backend:

```bash
python -m compileall -q backend
python -m pytest tests/test_place_attribution.py tests/test_place_details_attribution.py -v
python -m pytest -q --tb=short
python -m alembic check
```

Frontend:

```bash
npm run lint
npx next typegen
npx tsc --noEmit
npm run build
```

Browser verification:

- 장소 검색 및 상세 조회 Attribution 표시
- 즐겨찾기 및 일정 장소 정보 표시
- 동일 좌표 마커 그룹화
- 날짜별 지도 필터링
- InfoWindow 선택 상태 초기화
- 빈 날짜 처리
- Production 테스트 페이지 접근 제한

최종 테스트 결과 및 Build 결과는 실제 실행 로그를 기준으로 기록한다.

### 10. Technical Decisions & Trade-offs

- 외부 장소 데이터의 영구 저장보다 Place ID 기반 실시간 조회 구조를 유지한다.
- 지도 마커의 실제 위치를 변경하지 않고 동일 좌표를 그룹화한다.
- 공통 Attribution 컴포넌트를 사용하여 화면별 중복 구현을 줄인다.
- 좌표 집합의 변경 여부를 기준으로 지도 Bounds 재계산을 제어한다.
- 공식 정책 검토가 완료되지 않은 기능은 Feature Flag를 통해 공개를 보류한다.

### 11. Known Limitations & Future Improvements

- Google Maps 공식 정책 및 브랜드 표시 규격 최종 검증
- 개인정보처리방침 및 이용약관 작성
- 기존 여행 목적지 좌표의 출처 및 저장 조건 확인
- Legacy Marker에서 AdvancedMarker로의 전환
- 인접 좌표 기반 Marker Clustering
- Frontend 자동화 테스트 확대
- 실시간 장소 조회 요청량 및 비용 최적화
- 운영 환경 API Key 제한 검증

현재 구현은 외부 API 데이터 관리 위험을 줄이기 위한 기술적 개선이며, Google Maps Platform의 전체 정책 준수를 보장하는 것은 아니다.

## Day 47 — Frontend UI/UX Refactoring & Accessibility

### 개발 목표

여행 관리 서비스의 사용자 경험과 Frontend 코드의 유지보수성을 개선하기 위해 반복적으로 사용되는 UI 상태를 공통 컴포넌트로 분리하였다.

여행 목록, 여행 상세, 즐겨찾기 페이지에 일관된 상태 처리 구조를 적용하고, 네트워크 오류 및 부분적인 데이터 조회 실패 상황에서도 사용자가 서비스를 이용할 수 있도록 설계하였다.

### 1. 기존 문제점

- 페이지마다 로딩 Spinner와 오류 메시지를 개별적으로 구현
- 동일한 UI 코드 및 Tailwind CSS 스타일 반복
- 페이지별 오류 처리 및 재시도 UI의 일관성 부족
- 최초 데이터 조회와 기존 데이터 재조회 상태의 구분 필요
- 빈 데이터와 조회 실패 상태의 명확한 구분 필요
- 모바일 화면 및 키보드 접근성 개선 필요

### 2. 공통 UI 컴포넌트 구현

| Component | Responsibility |
|---|---|
| LoadingState | 데이터 조회 및 작업 진행 상태 표시 |
| Skeleton | 실제 콘텐츠를 대신하는 로딩 Placeholder |
| ErrorState | 오류 메시지 및 재시도 인터페이스 제공 |
| EmptyState | 데이터가 없는 상태와 다음 사용자 행동 안내 |
| StatusMessage | 성공, 정보, 경고, 오류 메시지 표시 |
| TripListSkeleton | 여행 목록 전용 Skeleton UI 구성 |

공통 컴포넌트는 TypeScript Props를 통해 설정할 수 있도록 구현하였다.

각 페이지는 API 호출과 비즈니스 상태를 관리하고, 공통 UI 컴포넌트는 전달받은 상태를 화면에 표현하도록 책임을 분리하였다.

### 3. Frontend UI Architecture

```mermaid
flowchart TD
    A[TripList] --> D[Shared UI Components]
    B[TripDetail] --> D
    C[FavoriteList] --> D

    D --> E[LoadingState]
    D --> F[Skeleton]
    D --> G[ErrorState]
    D --> H[EmptyState]
    D --> I[StatusMessage]

    A --> J[Trip API]
    B --> J
    C --> K[FavoriteContext]
    C --> L[useFavoriteSearch]

    J --> M[API Client]
    K --> M
    L --> M

    M --> N[FastAPI Backend]
```

공통 UI 컴포넌트가 API 또는 전역 상태에 직접 의존하지 않도록 설계하여 재사용성과 유지보수성을 확보하였다.

### 4. Loading & Skeleton UI

기존 Spinner 중심의 로딩 화면을 개선하기 위해 여행 목록에 Skeleton UI를 적용하였다.

- 실제 여행 카드와 유사한 Placeholder 구조
- 반응형 Grid 레이아웃
- 로딩 상태에 대한 화면 낭독기 안내
- 장식용 Skeleton 요소의 접근성 트리 제외
- 사용자 애니메이션 감소 설정 지원

Skeleton UI를 통해 콘텐츠가 표시될 공간을 미리 확보하고, 체감 로딩 경험과 레이아웃 안정성을 개선하는 방향으로 설계하였다.

실제 CLS 개선 수치는 추후 성능 측정을 통해 검증할 예정이다.

### 5. API Error Handling

공통 API 오류 처리 유틸리티를 구현하여 HTTP 상태 코드 및 네트워크 오류를 사용자 친화적인 메시지로 변환하였다.

| HTTP Status | Error Handling |
|---|---|
| 400 | 잘못된 요청 안내 |
| 401 | 인증 정보 만료 또는 로그인 필요 |
| 403 | 접근 권한 부족 |
| 404 | 요청한 데이터 없음 |
| 409 | 데이터 상태 충돌 |
| 422 | 입력값 검증 실패 |
| 429 | 요청 횟수 제한 |
| 500 | 서버 내부 오류 |
| 502 / 503 / 504 | 서비스 연결 오류 |

TimeoutError, AbortError 및 네트워크 요청 과정에서 발생할 수 있는 TypeError에 대한 메시지 처리도 추가하였다.

ErrorState는 오류 표시와 재시도 인터페이스를 담당하며, 실제 API 재호출은 상위 컴포넌트에서 관리한다.

자동 재시도는 도입하지 않았으며, 기존 인증 처리 및 도메인별 오류 처리 로직을 유지하였다.

### 6. UI State Management

최초 조회, 정상 조회, 빈 데이터, 오류, 재조회 상태를 구분하여 처리하도록 개선하였다.

```mermaid
flowchart TD
    A[Initial Request] --> B[Loading]
    B --> C{Request Success?}

    C -->|Yes| D{Data Exists?}
    C -->|No| E[ErrorState]

    D -->|Yes| F[Content]
    D -->|No| G[EmptyState]

    E -->|Manual Retry| B

    F --> H[Refreshing]
    H --> I{Refresh Success?}

    I -->|Yes| F
    I -->|No| J[Existing Data and Error Message]

    J -->|Manual Retry| H
```

| State | UI Strategy |
|---|---|
| Initial Loading | LoadingState 또는 Skeleton |
| Success | 실제 콘텐츠 렌더링 |
| Empty | EmptyState 및 사용자 행동 안내 |
| Error | ErrorState 및 수동 재시도 |
| Refreshing | 기존 데이터 유지 및 진행 상태 표시 |
| Partial Failure | 확인 가능한 결과 유지 및 경고 표시 |

기존 상태에서 계산 가능한 값은 별도의 State로 저장하지 않고 Derived State를 활용하였다.

### 7. TripList Refactoring

여행 목록 페이지에 공통 UI 컴포넌트를 적용하였다.

- 여행 목록 최초 조회 시 Skeleton 표시
- API 요청 실패 시 ErrorState 표시
- 여행 데이터가 없는 경우 EmptyState 표시
- 여행 생성 성공 시 StatusMessage 표시
- 오류 발생 후 수동 재시도 지원
- 기존 여행 생성 및 상세 페이지 이동 기능 유지

### 8. TripDetail Refactoring

여행 상세 페이지의 최초 조회와 기존 데이터 재조회 상태를 구분하였다.

여행 수정 또는 일정 변경 이후 최신 데이터를 조회하는 동안 기존 여행 정보를 유지하도록 구성하였다.

일반적인 재조회 실패 상황에서는 마지막으로 조회한 데이터와 오류 메시지를 함께 표시하고, 데이터 정합성을 위해 일부 변경 작업을 제한하였다.

여행 데이터가 존재하지 않거나 접근할 수 없는 경우에 대한 기존 404 처리 로직은 유지하였다.

### 9. FavoriteList Refactoring

즐겨찾기 페이지에 공통 UI 상태 처리 구조를 적용하였다.

- 최초 로딩과 기존 목록 재조회 구분
- 즐겨찾기 추가 및 삭제 진행 상태 표시
- 저장된 장소가 없는 상태와 검색 결과가 없는 상태 구분
- 검색어 초기화 기능 제공
- 즐겨찾기 목록 조회 오류 및 재시도 지원
- 기존 FavoriteContext 및 Custom Hook 재사용

Google 장소 정보의 실시간 조회 과정에서 일부 요청이 실패할 수 있으므로 Partial Failure 처리 구조를 유지하였다.

전체 장소 정보 조회가 완료되지 않더라도 정상적으로 확인된 검색 결과는 유지하고, 조회 실패 개수와 재시도 인터페이스를 제공한다.

### 10. Responsive Design

Tailwind CSS의 Mobile First 방식을 활용하여 화면 크기에 따른 레이아웃을 구성하였다.

| Viewport | Card Layout |
|---|---|
| Below 640px | 1 Column |
| 640px – 1023px | 2 Columns |
| 1024px and above | 3 Columns |

여행 목록과 즐겨찾기 목록에 반응형 Grid를 적용하고, 버튼 배치 및 긴 텍스트로 인한 Overflow 가능성을 고려하였다.

### 11. Accessibility Improvements

접근성을 고려한 Semantic HTML 및 WAI-ARIA 속성을 적용하였다.

- role="status"를 활용한 상태 메시지
- role="alert"를 활용한 오류 메시지
- aria-live를 활용한 동적 상태 안내
- aria-hidden을 활용한 장식용 요소 제외
- aria-busy를 활용한 데이터 갱신 상태 표시
- aria-label을 활용한 아이콘 버튼의 접근 가능한 이름 제공
- 검색창과 Label 연결
- focus-visible을 활용한 키보드 포커스 표시
- prefers-reduced-motion을 고려한 애니메이션
- EmptyState의 headingLevel Props를 활용한 제목 계층 구성

접근성 속성 적용만으로 WCAG 준수를 보장하지 않으므로 실제 키보드 탐색, 화면 낭독기 및 색상 대비 검증이 추가로 필요하다.

### 12. Technical Decisions

#### Component Composition

공통 UI 컴포넌트에 필요한 메시지, 아이콘, 버튼 및 Callback을 Props로 전달하도록 설계하였다.

EmptyState와 StatusMessage의 action Props를 통해 각 페이지에서 필요한 사용자 행동을 유연하게 구성할 수 있도록 하였다.

#### Separation of Concerns

API 호출 및 비즈니스 상태 관리와 UI 표현의 책임을 분리하였다.

공통 UI 컴포넌트는 직접 API를 호출하지 않으며, 상위 컴포넌트가 상태 및 재시도 동작을 제어한다.

#### Graceful Degradation

일부 데이터 조회가 실패하더라도 정상적으로 조회된 데이터를 활용할 수 있도록 구성하였다.

특히 여행 상세 재조회 및 즐겨찾기 장소 검색 과정에서 기존 데이터 또는 확인 가능한 결과를 유지하도록 설계하였다.

#### Dependency Management

새로운 외부 UI 라이브러리를 추가하지 않고 기존 React, TypeScript, Tailwind CSS 환경을 활용하였다.

Backend API, PostgreSQL Schema, Redis 및 지도 Feature Flag는 변경하지 않았다.

### 13. Testing & Verification

다음 검증 절차를 통해 기존 기능에 대한 회귀 테스트를 수행할 수 있도록 구성하였다.

```bash
# Frontend
cd frontend

npm run lint
npx next typegen
npx tsc --noEmit
npm run build
```

```bash
# Backend — Project Root
python -m compileall -q backend
python -m pytest -q
```

검증 대상:

- Authentication 및 Protected Route
- Trip CRUD
- Schedule CRUD 및 일정 충돌 검사
- Favorite 추가, 삭제 및 검색
- Google 장소 조회 및 출처 표시
- Loading, Error, Empty, Success 상태
- 네트워크 장애 및 재시도
- 부분 조회 실패 처리
- 모바일 반응형 레이아웃
- 키보드 및 화면 낭독기 접근성
- Production Build 및 Smoke Test

실제 테스트 결과 및 Lighthouse 측정값은 검증 완료 후 기록한다.

### 14. Known Limitations & Future Improvements

- Frontend 컴포넌트 자동화 테스트 추가 필요
- 실제 Skeleton 및 콘텐츠 간 레이아웃 이동 측정 필요
- Lighthouse 성능 Baseline 확보 및 비교 필요
- 동적 Live Region의 화면 낭독기 호환성 검증 필요
- 오류 및 알림 제거 이후 포커스 복원 개선 필요
- Google 장소 조회 요청의 추가적인 최적화 필요
- 기존 Google Maps 정책 및 출처 표시 관련 검증 과제 유지

### 15. Technologies

- Next.js
- React
- TypeScript
- Tailwind CSS
- React Context API
- Custom Hooks
- WAI-ARIA
- Semantic HTML
- Responsive Web Design
- ESLint
- Lighthouse

### Day 47 Summary

공통 UI 컴포넌트와 API 오류 처리 유틸리티를 도입하여 Frontend의 상태 표현 구조를 표준화하였다.

여행 목록, 여행 상세, 즐겨찾기 페이지에 일관된 사용자 경험을 제공하고, 네트워크 장애 및 부분 조회 실패 상황에서 복구 가능한 UI 구조를 설계하였다.

이를 통해 기능 구현 중심의 Frontend에서 재사용성, 유지보수성, 접근성 및 장애 대응을 고려하는 Frontend 아키텍처로 발전시켰다.