import React from 'react'

export default function DataTableViewer({ rows = [] }) {
  return (
    <div className="game-card rounded p-2 overflow-auto">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="text-left text-gray-300">
            <th className="px-2 py-1">ID</th>
            <th className="px-2 py-1">Name</th>
            <th className="px-2 py-1">Email</th>
            <th className="px-2 py-1">Notes</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.id} className="border-t border-gray-700">
              <td className="px-2 py-1 text-gray-200">{r.id}</td>
              <td className="px-2 py-1 text-gray-200">{r.name}</td>
              <td className="px-2 py-1 text-gray-200">{r.email}</td>
              <td className="px-2 py-1 text-gray-200">{r.notes}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
