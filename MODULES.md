# Modules (كل موديول لوحده)

التطبيق: `src/modules/<name>/api.ts` فيه مسارات الـ API والدوال بتاعت الموديول ده بس (auth, overview, products, orders, coupons, team, notifications). الأساس المشترك الوحيد: `src/core/http.ts` (الطلب والتوكن). كل شاشة ليها `ErrorBoundary` خاص بيها: لو شاشة وقعت، الباقي يفضل شغال.
الباك (`ibusiness_medical`): `routes/merchant_v1/{auth,stores,overview,products,coupons,staff,orders}.php`، كل ملف موديول مستقل (نفس المسارات والـ middleware بالظبط). دخول اليوزر نيم: `App\Support\MerchantLogin`.
