export function ComingSoon() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-white to-orange-50 flex flex-col items-center justify-center px-6">
      <img src="/logo.png" alt="Carefullycare Logo" className="h-24 w-auto rounded-xl mb-6" />
      <span className="text-3xl font-bold mb-8">
        <span className="text-teal-600">Care</span>
        <span className="text-orange-500">fully</span>
        <span className="text-teal-600">care</span>
      </span>

      <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-8">
        Coming soon...
      </h1>

      <p className="text-lg text-gray-600 max-w-xl text-center leading-relaxed">
        Carefullycare.com was born of the idea that everyone should have access to childcare,
        no matter what your economic or employment status is, where you work or where you live.
      </p>
    </div>
  );
}
