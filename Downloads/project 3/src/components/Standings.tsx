import React from 'react';
import { Trophy, TrendingUp, Award, Target } from 'lucide-react';
import { mockStandings } from '../data/mockData';

const Standings: React.FC = () => {
  const maxPoints = Math.max(...mockStandings.map(s => s.points));

  return (
    <div className="space-y-6">
      {/* Championship Leader */}
      <div className="bg-gradient-to-r from-yellow-600 to-yellow-700 rounded-xl p-6 border border-yellow-500/30">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="bg-yellow-500 p-3 rounded-full">
              <Trophy className="w-8 h-8 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">Championship Leader</h2>
              <div className="flex items-center space-x-4 mt-2">
                <div className="text-white">
                  <div className="text-xl font-bold">{mockStandings[0].driver.name}</div>
                  <div className="text-yellow-200">{mockStandings[0].driver.team}</div>
                </div>
                <div className="text-white text-right">
                  <div className="text-2xl font-bold">{mockStandings[0].points} pts</div>
                  <div className="text-yellow-200">{mockStandings[0].wins} wins</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Standings Table */}
      <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
        <div className="px-6 py-4 bg-gray-900 border-b border-gray-700">
          <h3 className="text-xl font-bold text-white">Driver Standings</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-900">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  Position
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  Driver
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                  Team
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-400 uppercase tracking-wider">
                  Points
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-400 uppercase tracking-wider">
                  Wins
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-400 uppercase tracking-wider">
                  Podiums
                </th>
              </tr>
            </thead>
            <tbody className="bg-gray-800 divide-y divide-gray-700">
              {mockStandings.map((standing, index) => (
                <tr
                  key={standing.driver.id}
                  className={`hover:bg-gray-700 transition-colors ${
                    index < 3 ? 'bg-gray-750' : ''
                  }`}
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center space-x-3">
                      <div className={`flex items-center justify-center w-8 h-8 rounded-full font-bold text-sm ${
                        index === 0 ? 'bg-yellow-600 text-white' :
                        index === 1 ? 'bg-gray-400 text-white' :
                        index === 2 ? 'bg-yellow-700 text-white' :
                        'bg-gray-600 text-gray-300'
                      }`}>
                        {standing.position}
                      </div>
                      {index < 3 && (
                        <div className={`${
                          index === 0 ? 'text-yellow-400' :
                          index === 1 ? 'text-gray-400' :
                          'text-yellow-600'
                        }`}>
                          {index === 0 ? <Trophy className="w-5 h-5" /> :
                           index === 1 ? <Award className="w-5 h-5" /> :
                           <Target className="w-5 h-5" />}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center space-x-3">
                      <div
                        className="w-4 h-4 rounded-full"
                        style={{ backgroundColor: standing.driver.color }}
                      />
                      <div>
                        <div className="text-sm font-medium text-white">
                          {standing.driver.name}
                        </div>
                        <div className="text-xs text-gray-400">
                          #{standing.driver.number}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                    {standing.driver.team}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end space-x-2">
                      <div className="text-lg font-bold text-white">
                        {standing.points}
                      </div>
                      <div
                        className="h-2 rounded-full bg-red-600"
                        style={{
                          width: `${Math.max(20, (standing.points / maxPoints) * 60)}px`
                        }}
                      />
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end space-x-1">
                      <TrendingUp className="w-4 h-4 text-green-400" />
                      <span className="text-sm font-medium text-white">
                        {standing.wins}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end space-x-1">
                      <Award className="w-4 h-4 text-yellow-400" />
                      <span className="text-sm font-medium text-white">
                        {standing.podiums}
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <div className="flex items-center space-x-3 mb-4">
            <Trophy className="w-6 h-6 text-yellow-400" />
            <h4 className="text-lg font-bold text-white">Most Wins</h4>
          </div>
          <div className="space-y-2">
            {mockStandings
              .sort((a, b) => b.wins - a.wins)
              .slice(0, 3)
              .map((standing, index) => (
                <div key={standing.driver.id} className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="text-gray-400 text-sm w-4">{index + 1}</div>
                    <div className="text-white text-sm">{standing.driver.abbreviation}</div>
                  </div>
                  <div className="text-white font-bold">{standing.wins}</div>
                </div>
              ))}
          </div>
        </div>

        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <div className="flex items-center space-x-3 mb-4">
            <Award className="w-6 h-6 text-orange-400" />
            <h4 className="text-lg font-bold text-white">Most Podiums</h4>
          </div>
          <div className="space-y-2">
            {mockStandings
              .sort((a, b) => b.podiums - a.podiums)
              .slice(0, 3)
              .map((standing, index) => (
                <div key={standing.driver.id} className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="text-gray-400 text-sm w-4">{index + 1}</div>
                    <div className="text-white text-sm">{standing.driver.abbreviation}</div>
                  </div>
                  <div className="text-white font-bold">{standing.podiums}</div>
                </div>
              ))}
          </div>
        </div>

        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <div className="flex items-center space-x-3 mb-4">
            <TrendingUp className="w-6 h-6 text-green-400" />
            <h4 className="text-lg font-bold text-white">Points Leaders</h4>
          </div>
          <div className="space-y-2">
            {mockStandings
              .slice(0, 3)
              .map((standing, index) => (
                <div key={standing.driver.id} className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="text-gray-400 text-sm w-4">{index + 1}</div>
                    <div className="text-white text-sm">{standing.driver.abbreviation}</div>
                  </div>
                  <div className="text-white font-bold">{standing.points}</div>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Standings;