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

