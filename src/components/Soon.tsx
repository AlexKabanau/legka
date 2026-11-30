export default function Soon({ title }: { title: string }) {
  return (
    <div>
      <h1 className="font-display text-2xl">{title}</h1>
      <div className="card mt-6 p-8 text-center text-gray-400">Скоро</div>
    </div>
  );
}
