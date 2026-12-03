# CXR Explorer

Demo tương tác tiếng Việt cho MIP Topic 1. Giao diện hiển thị bốn ảnh Montgomery (hai Normal, hai TB), năm phương pháp tăng cường, ROI, metrics, histogram và CSV.

## Cấu trúc

```text
frontend/                 HTML, CSS, JavaScript và ảnh PNG xem trước
backend/server.mjs        HTTP server local, phục vụ giao diện và API
backend/data/results.json Kết quả thực nghiệm đã tính trước
check.mjs                 Kiểm tra dữ liệu và ảnh
```

Backend chỉ cung cấp dữ liệu đã tính trước. Dự án này không có mã xử lý ảnh Python hoặc dataset gốc.

## Chạy local

Cần Node.js 18 trở lên. Từ thư mục dự án:

```sh
node check.mjs
node backend/server.mjs
```

Mở http://localhost:8765. API dữ liệu ở http://localhost:8765/api/results. Có thể đổi cổng bằng `PORT=3000 node backend/server.mjs`. Không cần cài package.

## Dữ liệu

Các tổ hợp tham số được tính trước bằng `MIP/src/enhance.py` và `MIP/src/metrics.py` trong dự án MIP gốc. Có 25 cấu hình cho mỗi ảnh, gồm cấu hình dùng trong báo cáo. Ảnh PNG là bản xem trước cạnh dài 1024 px; metrics và histogram được tính ở độ phân giải gốc trong ROI phổi.

Để tạo lại dữ liệu, cần dự án MIP gốc, dataset local, OpenCV và NumPy. Lệnh từ thư mục gốc của MIP là `python3 scripts/build_demo_assets.py`. Sau khi tạo, đặt `results.json` vào `backend/data/` và ảnh PNG vào `frontend/assets/`.

`.openai/hosting.json` là cấu hình của nền tảng Sites cũ; bản deploy Vercel dùng `vercel.json`.

## Triển khai Vercel

`vercel.json` chạy `node scripts/build.mjs` và xuất thư mục `build/`. Bản deploy chứa ảnh và dữ liệu tính sẵn; `/api/results` được ánh xạ đến JSON tĩnh. Không cần Supabase hoặc biến môi trường. Chạy `node scripts/build.mjs` để kiểm tra bản build trước khi deploy.

Nguồn: NLM Montgomery County Chest X-ray Set; Jaeger et al. (2014). Công cụ dùng để học xử lý ảnh, không dùng để chẩn đoán.
