# API Postman Collection - Dashboard DMS

Tai lieu nay tong hop URL, body mau va tham so de test nhanh tren Postman cho dashboard.

## 1) URL de test Postman

- Dev proxy (khi chay Vite local):
  - `http://localhost:5173/api/dms/webresources/ios`
- Direct DMS (goi thang backend):
  - `http://lifesfood.thienhaisoft.com:3580/webresources/ios`

Luu y:
- Neu test bang Postman, uu tien dung URL direct DMS de khong phu thuoc app dang chay local.
- Neu test URL dev proxy thi can mo app local bang `npm run dev`.

## 2) Request setup chung

- Method: `POST`
- Headers:
  - `Content-Type: application/x-www-form-urlencoded`
- Body (raw):

```json
{
  "MESSAGE": "DMS.PKG_DASHBOARD.<procedure_name>",
  "PARAMS": [
    {
      "p1": "1",
      "p2": "1",
      "p3": "1",
      "p4": "1/2/2026"
    }
  ]
}
```

Luu y ngay:
- Nen dung format: `1/2/2026` (khong bat buoc zero-padding).
- Backend van co the chap nhan `01/02/2026` tuy procedure.

## 3) Danh sach MESSAGE dang dung trong app

- `DMS.PKG_DASHBOARD.get_targer_month`
- `DMS.PKG_DASHBOARD.get_targer_days`
- `DMS.PKG_DASHBOARD.get_targer_npp`
- `DMS.PKG_DASHBOARD.get_targer_nv`
- `DMS.PKG_DASHBOARD.get_targer_main`
- `DMS.PKG_DASHBOARD.get_nvbh_detail`
- `DMS.PKG_TEST.get_nvbh_tonghop` (tổng hợp NVBH — thay cho PKG_DASHBOARD cũ)
- `DMS.PKG_DASHBOARD.get_tongquan_top_npp`
- `DMS.PKG_DASHBOARD.get_tongquan_nganhhang`
- `DMS.PKG_DASHBOARD.get_sp_trongtam`
- `DMS.PKG_DASHBOARD.get_canhbao`
- `DMS.PKG_DASHBOARD.get_xuhuong_year`
- `DMS.PKG_DASHBOARD.get_xuhuong_month`
- `DMS.PKG_DASHBOARD.get_canhbao_detail_npp`
- `DMS.PKG_DASHBOARD.get_canhbao_detail_nv`
- `DMS.PKG_DASHBOARD.get_canhbao_detail_all`
- `DMS.PKG_DASHBOARD.get_quanly`
- `DMS.PKG_DASHBOARD.get_quanly_nv`

## 4) Muc rieng cho API Quan ly

### 4.1 `DMS.PKG_DASHBOARD.get_quanly`

Y nghia:
- `p5 = 1`: danh sach RSM
- `p5 = 2`: danh sach ASM
- `p5 = 3`: danh sach GS khu vuc

Request mau (RSM - p5=1):

```json
{
  "MESSAGE": "DMS.PKG_DASHBOARD.get_quanly",
  "PARAMS": [
    {
      "p1": "1",
      "p2": "7668",
      "p3": "ASM",
      "p4": "1/2/2026",
      "p5": "1"
    }
  ]
}
```

Request mau (ASM - p5=2):

```json
{
  "MESSAGE": "DMS.PKG_DASHBOARD.get_quanly",
  "PARAMS": [
    {
      "p1": "1",
      "p2": "7668",
      "p3": "ASM",
      "p4": "1/2/2026",
      "p5": "2"
    }
  ]
}
```

Request mau (GS - p5=3):

```json
{
  "MESSAGE": "DMS.PKG_DASHBOARD.get_quanly",
  "PARAMS": [
    {
      "p1": "1",
      "p2": "7668",
      "p3": "ASM",
      "p4": "1/2/2026",
      "p5": "3"
    }
  ]
}
```

Output chinh:
- `MANV`, `TENNV`, `CHITIEU`, `THUCHIEN`, `PHANTRAM`

Canh bao:
- Truong hop backend tra `PHANTRAM = "%"`, can tinh lai tren frontend:
  - `PHANTRAM = THUCHIEN / CHITIEU * 100` (neu `CHITIEU > 0`).

### 4.2 `DMS.PKG_DASHBOARD.get_quanly_nv`

Y nghia:
- `p5`: ma nhan vien quan ly da chon (thuong la ma GS), vi du:
  - `73-3_GS0001`
  - `37-3_GS0001`

Request mau:

```json
{
  "MESSAGE": "DMS.PKG_DASHBOARD.get_quanly_nv",
  "PARAMS": [
    {
      "p1": "1",
      "p2": "7668",
      "p3": "ASM",
      "p4": "1/2/2026",
      "p5": "73-3_GS0001"
    }
  ]
}
```

Output chinh:
- `STATUS`, `NVCODE`, `NVNAME`, `CHITIEU`, `THUCHIEN`, `THUCHIENPT`, `ASOPT`, `VIENGTHAM`, `VIENGTHAMPT`

## 5) Ghi chu loi thuong gap khi test Postman

- 400/500 do sai key JSON:
  - Dung dung key `MESSAGE` va `PARAMS` (chu hoa).
- 404 do sai URL:
  - Dung dung `/webresources/ios`.
- CORS/khong vao duoc:
  - Postman thuong khong bi CORS, nhung browser thi co.
- Sai ket qua do role/user:
  - Thu `p2`, `p3` theo dung vai tro thuc te (`RSM`, `ASM`, ...).
- Ty le phan tram khong dung:
  - Neu backend tra `%` thi tinh lai ty le o client.

